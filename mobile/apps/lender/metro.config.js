const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(__dirname, '../..');

const config = getDefaultConfig(projectRoot);

// Watch all files within the mobile root/workspace
config.watchFolders = [workspaceRoot];

// Let Metro know where to resolve packages
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Add extra node modules alias for @lendwise/shared
config.resolver.extraNodeModules = {
  '@lendwise/shared': path.resolve(workspaceRoot, 'packages/shared/src'),
};

module.exports = config;
