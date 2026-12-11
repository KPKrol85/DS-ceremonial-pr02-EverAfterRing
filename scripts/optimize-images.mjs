import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const sourceRoot = path.join(projectRoot, "assets", "img-src");
const outputRoot = path.join(projectRoot, "assets", "img");

const supportedExtensions = new Set([".jpg", ".jpeg", ".png"]);
const targetWidths = [400, 800, 1200];
// Each Sharp operation already spreads its work across libvips threads (one per CPU core by
// default) and occupies one thread of libuv's shared pool (four by default). Two operations in
// flight keep the CPU busy while bounding peak memory during AVIF encoding and leaving pool
// threads free for file-system work.
const maxConcurrentOperations = 2;
const formats = [
  {
    extension: "jpg",
    save: (image) => image.jpeg({ quality: 82, mozjpeg: true })
  },
  {
    extension: "webp",
    save: (image) => image.webp({ quality: 80 })
  },
  {
    extension: "avif",
    save: (image) => image.avif({ quality: 50 })
  }
];

// Expected, actionable failures: reported without a stack trace, followed by one line per detail.
class ImageOptimizationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = "ImageOptimizationError";
    this.details = details;
  }
}

const toPosixPath = (filePath) => filePath.split(path.sep).join("/");
const toDisplayPath = (filePath) => toPosixPath(path.relative(projectRoot, filePath));
const compareStrings = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const pluralize = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`;
const describeError = (error) => (error instanceof Error ? error.message : String(error));
const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

const formatBytes = (bytes) =>
  bytes >= 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(2)} MiB` : `${(bytes / 1024).toFixed(1)} KiB`;

const readFiles = async (directory, matchesName) => {
  let entries;

  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const files = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return readFiles(entryPath, matchesName);
      }

      if (!entry.isFile()) {
        return [];
      }

      return matchesName(entry.name) ? [entryPath] : [];
    })
  );

  return files.flat();
};

// Runs `task` for every item with at most `limit` tasks in flight and keeps results in input
// order. After the first failure no new task starts; running tasks settle before it is rethrown.
const mapWithConcurrency = async (items, limit, task) => {
  const results = new Array(items.length);
  let nextIndex = 0;
  let failed = false;
  let firstError;

  const worker = async () => {
    while (!failed && nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;

      try {
        results[index] = await task(items[index]);
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));

  if (failed) {
    throw firstError;
  }

  return results;
};

const discoverSources = async () => {
  const sourcePaths = await readFiles(sourceRoot, (filename) =>
    supportedExtensions.has(path.extname(filename).toLowerCase())
  );

  return sourcePaths
    .map((sourcePath) => {
      const relativePath = toPosixPath(path.relative(sourceRoot, sourcePath));
      const { dir, name } = path.posix.parse(relativePath);

      return { sourcePath, relativePath, outputStem: path.posix.join(dir, name) };
    })
    .sort((a, b) => compareStrings(a.relativePath, b.relativePath));
};

// Variants are named `{basename}-{width}.{extension}`, so two sources in the same relative
// directory collide when they share a basename (`photo.jpg` and `photo.png`) or differ only in
// letter case (`Photo.png` and `photo.png`), which case-insensitive file systems treat as one file.
const assertNoOutputCollisions = (sources) => {
  const sourcesByStem = new Map();

  sources.forEach((source) => {
    const key = source.outputStem.toLowerCase();
    sourcesByStem.set(key, [...(sourcesByStem.get(key) ?? []), source]);
  });

  const collisions = [...sourcesByStem.values()].filter((group) => group.length > 1);

  if (collisions.length === 0) {
    return;
  }

  const outputExtensions = formats.map(({ extension }) => extension).join(",");

  throw new ImageOptimizationError(
    `${pluralize(collisions.length, "source basename collision")} found; the sources in each group would write the same variant files. Rename the conflicting sources; no variants were written.`,
    collisions.map((group) => {
      const sourcePaths = group.map(({ sourcePath }) => toDisplayPath(sourcePath)).join(", ");
      const outputPattern = `${toDisplayPath(path.join(outputRoot, group[0].outputStem))}-{width}.{${outputExtensions}}`;

      return `${sourcePaths} → ${outputPattern}`;
    })
  );
};

const readSourceDimensions = async (source) => {
  let metadata;

  try {
    metadata = await sharp(source.sourcePath).metadata();
  } catch (error) {
    throw new Error(`cannot read image metadata (${describeError(error)})`);
  }

  const { width: storedWidth, height: storedHeight, orientation = 1 } = metadata;

  if (!isPositiveInteger(storedWidth) || !isPositiveInteger(storedHeight)) {
    throw new Error(`invalid dimensions ${storedWidth} × ${storedHeight} px`);
  }

  // `autoOrient` holds the dimensions after EXIF orientation; orientations 5–8 swap width and height.
  const { width, height } = metadata.autoOrient ?? { width: storedWidth, height: storedHeight };

  if (!isPositiveInteger(width) || !isPositiveInteger(height)) {
    throw new Error(`invalid oriented dimensions ${width} × ${height} px (EXIF orientation ${orientation})`);
  }

  return { width, height, orientation };
};

const getOutputWidths = (sourceWidth) => {
  const availableWidths = targetWidths.filter((width) => width <= sourceWidth);

  if (!availableWidths.includes(sourceWidth)) {
    availableWidths.push(sourceWidth);
  }

  return [...new Set(availableWidths)].sort((a, b) => a - b);
};

// Check every source's metadata and dimensions before writing variants and report failures together.
// Decoding, encoding, and writing happen during generation and can fail after earlier variants
// have already been written.
const inspectSources = async (sources) => {
  const inspectedSources = await mapWithConcurrency(sources, maxConcurrentOperations, async (source) => {
    try {
      return { ...source, ...(await readSourceDimensions(source)) };
    } catch (error) {
      return { ...source, problem: describeError(error) };
    }
  });
  const invalidSources = inspectedSources.filter(({ problem }) => problem);

  if (invalidSources.length > 0) {
    throw new ImageOptimizationError(
      `${pluralize(invalidSources.length, "source image")} failed validation; no variants were written.`,
      invalidSources.map(({ sourcePath, problem }) => `${toDisplayPath(sourcePath)}: ${problem}`)
    );
  }

  return inspectedSources.map((source) => ({ ...source, widths: getOutputWidths(source.width) }));
};

const planVariants = (sources) =>
  sources.flatMap((source) =>
    source.widths.flatMap((width) =>
      formats.map((format) => ({
        source,
        width,
        format,
        outputPath: path.join(outputRoot, `${source.outputStem}-${width}.${format.extension}`)
      }))
    )
  );

const generateVariant = async ({ source, width, format, outputPath }) => {
  const image = sharp(source.sourcePath).autoOrient().resize({ width, withoutEnlargement: true });
  let info;

  try {
    info = await format.save(image).toFile(outputPath);
  } catch (error) {
    throw new ImageOptimizationError(
      `Could not write ${toDisplayPath(outputPath)} from ${toDisplayPath(source.sourcePath)}: ${describeError(error)}`
    );
  }

  // The width descriptor in the filename must be exact; the height may differ from the
  // proportional value by Sharp's rounding only.
  const expectedHeight = Math.round((source.height * width) / source.width);

  if (info.width !== width || Math.abs(info.height - expectedHeight) > 1) {
    throw new ImageOptimizationError(
      `${toDisplayPath(outputPath)} is ${info.width} × ${info.height} px, expected ${width} × ${expectedHeight} px from ${toDisplayPath(source.sourcePath)} (${source.width} × ${source.height} px).`
    );
  }

  return { extension: format.extension, size: info.size };
};

const generateVariants = async (variants) => {
  const outputDirectories = [...new Set(variants.map(({ outputPath }) => path.dirname(outputPath)))];

  for (const directory of outputDirectories) {
    await mkdir(directory, { recursive: true });
  }

  return mapWithConcurrency(variants, maxConcurrentOperations, generateVariant);
};

const reportSources = (sources) => {
  if (sources.length === 0) {
    console.log(`No source images found in ${toDisplayPath(sourceRoot)}. Skipping image optimization.`);
    return;
  }

  console.log(`Found ${pluralize(sources.length, "source image")} in ${toDisplayPath(sourceRoot)}:`);
  sources.forEach(({ relativePath, width, height, orientation, widths }) => {
    const orientationNote = orientation === 1 ? "" : ` (EXIF orientation ${orientation} applied)`;
    console.log(`- ${relativePath}: ${width} × ${height} px${orientationNote} → ${widths.join(", ")} px`);
  });
};

const reportGeneratedVariants = (generatedVariants) => {
  if (generatedVariants.length === 0) {
    return;
  }

  const totalSize = generatedVariants.reduce((sum, { size }) => sum + size, 0);

  console.log(`Generated ${pluralize(generatedVariants.length, "variant")}, ${formatBytes(totalSize)} in total:`);
  formats.forEach(({ extension }) => {
    const matching = generatedVariants.filter((variant) => variant.extension === extension);
    const size = matching.reduce((sum, variant) => sum + variant.size, 0);
    console.log(`- ${extension}: ${pluralize(matching.length, "variant")}, ${formatBytes(size)}`);
  });
};

const isGeneratedVariant = (filename) => {
  const { name, ext } = path.parse(filename);
  return /^.+-[1-9]\d*$/s.test(name) && formats.some(({ extension }) => ext === `.${extension}`);
};

const outputPathKey = (filePath) => process.platform === "win32" ? filePath.toLowerCase() : filePath;

const reportStaleVariants = async (outputPaths) => {
  const expectedPaths = new Set(outputPaths.map(outputPathKey));
  const variants = await readFiles(outputRoot, isGeneratedVariant);
  const stalePaths = variants
    .filter((filePath) => !expectedPaths.has(outputPathKey(filePath)))
    .map(toDisplayPath)
    .sort(compareStrings);

  if (stalePaths.length === 0) {
    console.log("No stale generated image variants found.");
    return 0;
  }

  const label = stalePaths.length === 1 ? "variant" : "variants";
  console.warn(`Found ${stalePaths.length} stale generated image ${label}. These files were left untouched:`);
  stalePaths.forEach((filePath) => console.warn(`- ${filePath}`));

  return stalePaths.length;
};

const main = async () => {
  const sources = await discoverSources();

  assertNoOutputCollisions(sources);

  const inspectedSources = await inspectSources(sources);
  const variants = planVariants(inspectedSources);

  reportSources(inspectedSources);

  if (variants.length > 0) {
    console.log(
      `Generating ${pluralize(variants.length, "variant")} with up to ${maxConcurrentOperations} concurrent Sharp operations…`
    );
  }

  const generatedVariants = await generateVariants(variants);

  reportGeneratedVariants(generatedVariants);

  const staleCount = await reportStaleVariants(variants.map(({ outputPath }) => outputPath));

  console.log(
    `Image optimization completed: ${pluralize(inspectedSources.length, "source")}, ${pluralize(generatedVariants.length, "variant")}, ${pluralize(staleCount, "stale variant")} left untouched.`
  );
};

main().catch((error) => {
  if (error instanceof ImageOptimizationError) {
    console.error(`Image optimization failed: ${error.message}`);
    error.details.forEach((detail) => console.error(`- ${detail}`));
  } else {
    console.error("Image optimization failed with an unexpected error:");
    console.error(error);
  }

  process.exitCode = 1;
});
