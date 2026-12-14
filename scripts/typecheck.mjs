import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const PROJECTS = [
  'packages/shared/tsconfig.json',
  'apps/api/tsconfig.json',
  'apps/web/tsconfig.app.json',
  'apps/web/tsconfig.node.json',
];

const formatHost = {
  getCanonicalFileName: (path) => path,
  getCurrentDirectory: () => ROOT_DIR,
  getNewLine: () => ts.sys.newLine,
};

const sharedDtsCache = new Map();

function checkProject(relativeConfigPath) {
  const configPath = resolve(ROOT_DIR, relativeConfigPath);
  const configFile = ts.readConfigFile(configPath, (path) => ts.sys.readFile(path));
  if (configFile.error !== undefined) {
    return [configFile.error];
  }

  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(configPath),
    { noEmit: true, incremental: true },
    configPath,
  );
  if (parsed.errors.length > 0) {
    return parsed.errors;
  }

  const host = ts.createIncrementalCompilerHost(parsed.options);
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, languageVersionOrOptions, onError, shouldCreateNewSourceFile) => {
    if (
      !shouldCreateNewSourceFile &&
      fileName.endsWith('.d.ts') &&
      fileName.includes('node_modules')
    ) {
      const cached = sharedDtsCache.get(fileName);
      if (cached !== undefined) {
        return cached;
      }
      const created = originalGetSourceFile(
        fileName,
        languageVersionOrOptions,
        onError,
        shouldCreateNewSourceFile,
      );
      if (created !== undefined) {
        sharedDtsCache.set(fileName, created);
      }
      return created;
    }
    return originalGetSourceFile(
      fileName,
      languageVersionOrOptions,
      onError,
      shouldCreateNewSourceFile,
    );
  };

  const program = ts.createIncrementalProgram({
    rootNames: parsed.fileNames,
    options: parsed.options,
    host,
    configFileParsingDiagnostics: parsed.errors,
  });

  const diagnostics = [
    ...program.getConfigFileParsingDiagnostics(),
    ...program.getOptionsDiagnostics(),
    ...program.getGlobalDiagnostics(),
    ...program.getSyntacticDiagnostics(),
    ...program.getSemanticDiagnostics(),
  ];

  // Persist updated tsBuildInfoFile (respecting noEmit: true).
  const emitResult = program.emit();
  diagnostics.push(...emitResult.diagnostics);

  return diagnostics;
}

const allDiagnostics = [];
for (const project of PROJECTS) {
  allDiagnostics.push(...checkProject(project));
}

if (allDiagnostics.length > 0) {
  process.stderr.write(ts.formatDiagnosticsWithColorAndContext(allDiagnostics, formatHost));
  process.exit(1);
}
