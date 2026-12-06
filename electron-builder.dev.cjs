const packageJson = require('./package.json')

module.exports = {
  ...packageJson.build,
  appId: 'io.bisheng.dev',
  productName: '三云Buddy Dev',
  protocols: [
    {
      name: '三云Buddy Dev Enterprise Login',
      schemes: ['bisheng-dev']
    }
  ],
  directories: {
    ...packageJson.build.directories,
    output: 'dist-dev'
  },
  extraMetadata: {
    name: 'bisheng-dev',
    productName: '三云Buddy Dev',
    dshDesktopChannel: 'development'
  },
  artifactName: 'bisheng-dev-${os}-${arch}.${ext}',
  linux: {
    ...packageJson.build.linux,
    executableName: 'bisheng-dev',
    artifactName: 'bisheng-dev-linux-${arch}-${version}.${ext}'
  },
  deb: { ...packageJson.build.deb, packageName: 'bisheng-dev' },
  nsis: {
    ...packageJson.build.nsis,
    artifactName: 'bisheng-dev-windows-${arch}-setup.${ext}'
  },
  publish: null
}
