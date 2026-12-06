const packageJson = require('./package.json')

module.exports = {
  ...packageJson.build,
  appId: 'io.sanyunbuddy.dev',
  productName: '三云Buddy Dev',
  protocols: [
    {
      name: '三云Buddy Dev Enterprise Login',
      schemes: ['sanyunbuddy-dev']
    }
  ],
  directories: {
    ...packageJson.build.directories,
    output: 'dist-dev'
  },
  extraMetadata: {
    name: 'sanyunbuddy-dev',
    productName: '三云Buddy Dev',
    dshDesktopChannel: 'development'
  },
  artifactName: 'sanyunbuddy-dev-${os}-${arch}.${ext}',
  linux: {
    ...packageJson.build.linux,
    executableName: 'sanyunbuddy-dev',
    artifactName: 'sanyunbuddy-dev-linux-${arch}-${version}.${ext}'
  },
  deb: { ...packageJson.build.deb, packageName: 'sanyunbuddy-dev' },
  nsis: {
    ...packageJson.build.nsis,
    artifactName: 'sanyunbuddy-dev-windows-${arch}-setup.${ext}'
  },
  publish: null
}
