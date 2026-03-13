/**
 * 获取应用版本信息
 * @returns {Promise<Object>} 包含版本信息的对象
 * @example
 * getAppVersion().then(info => {
 *   console.log('版本名称:', info.version);      // 1.0.0
 *   console.log('版本号:', info.versionCode);    // 100
 * });
 */
export function getAppVersion() {
  return new Promise((resolve) => {
    // 检查是否为APP-PLUS环境
    if (typeof plus !== 'undefined') {
      try {
        // 优先从本地存储获取版本信息（更新后保存的）
        try {
          const storedVersion = uni.getStorageSync('appVersion');
          if (storedVersion && typeof storedVersion === 'string' && storedVersion.match(/^\d+\.\d+\.\d+$/)) {
            console.log('从本地存储获取版本信息:', storedVersion);
            // 尝试获取版本号
            let versionCode = 100;
            try {
              // 强制清除manifest缓存，确保获取最新版本信息
              delete plus.runtime.manifest;
              const manifest = plus.runtime.manifest;
              if (manifest) {
                if (manifest.versionCode) {
                  versionCode = manifest.versionCode;
                } else if (manifest.package && manifest.package.versionCode) {
                  versionCode = manifest.package.versionCode;
                } else if (manifest.version && manifest.version.code) {
                  versionCode = manifest.version.code;
                }
              }
            } catch (e) {
              console.log('获取版本号失败:', e);
            }
            resolve({
              version: storedVersion,
              versionCode
            });
            return;
          }
        } catch (e) {
          console.log('从本地存储获取版本信息失败:', e);
        }
        
        // 尝试使用uni.getAppBaseInfo()获取版本信息，但过滤掉基座版本
        try {
          const appInfo = uni.getAppBaseInfo();
          console.log('uni.getAppBaseInfo():', appInfo);
          if (appInfo) {
            // 优先使用appWgtVersion作为应用版本（这是我们应用的实际版本）
            if (appInfo.appWgtVersion) {
              const version = appInfo.appWgtVersion;
              // 尝试获取版本号
              let versionCode = 100;
              try {
                // 强制清除manifest缓存，确保获取最新版本信息
                delete plus.runtime.manifest;
                const manifest = plus.runtime.manifest;
                if (manifest) {
                  if (manifest.versionCode) {
                    versionCode = manifest.versionCode;
                  } else if (manifest.package && manifest.package.versionCode) {
                    versionCode = manifest.package.versionCode;
                  } else if (manifest.version && manifest.version.code) {
                    versionCode = manifest.version.code;
                  }
                }
              } catch (e) {
                console.log('获取版本号失败:', e);
              }
              console.log('从uni.getAppBaseInfo()的appWgtVersion获取版本信息:', { version, versionCode });
              resolve({ version, versionCode });
              return;
            }
            // 如果没有appWgtVersion，再尝试使用appVersion
            else if (appInfo.appVersion) {
              // 检查是否为基座版本（通常基座版本号较大）
              const version = appInfo.appVersion;
              let versionCode = parseInt(appInfo.appVersionCode) || 100;
              
              // 尝试从manifest获取版本号
              try {
                // 强制清除manifest缓存，确保获取最新版本信息
                delete plus.runtime.manifest;
                const manifest = plus.runtime.manifest;
                if (manifest) {
                  if (manifest.versionCode) {
                    versionCode = manifest.versionCode;
                  } else if (manifest.package && manifest.package.versionCode) {
                    versionCode = manifest.package.versionCode;
                  } else if (manifest.version && manifest.version.code) {
                    versionCode = manifest.version.code;
                  }
                }
              } catch (e) {
                console.log('获取版本号失败:', e);
              }
              
              // 如果版本号大于1000，可能是基座版本，使用manifest中的版本号
              if (versionCode > 1000) {
                try {
                  // 强制清除manifest缓存，确保获取最新版本信息
                  delete plus.runtime.manifest;
                  const manifest = plus.runtime.manifest;
                  if (manifest) {
                    let manifestVersion = '1.0.1';
                    if (manifest.versionName) {
                      manifestVersion = manifest.versionName;
                    } else if (manifest.package && manifest.package.versionName) {
                      manifestVersion = manifest.package.versionName;
                    } else if (manifest.version && manifest.version.name) {
                      manifestVersion = manifest.version.name;
                    }
                    console.log('检测到可能是基座版本，使用manifest中的版本信息');
                    resolve({
                      version: manifestVersion,
                      versionCode: manifest.versionCode || 100
                    });
                    return;
                  }
                } catch (e) {
                  console.log('获取manifest失败:', e);
                }
              }
              
              console.log('从uni.getAppBaseInfo()的appVersion获取版本信息:', { version, versionCode });
              resolve({ version, versionCode });
              return;
            }
          }
        } catch (e) {
          console.log('uni.getAppBaseInfo()失败:', e);
        }
        
        // 从manifest.json中获取版本信息
        let manifest = null;
        try {
          // 强制清除manifest缓存，确保获取最新版本信息
          delete plus.runtime.manifest;
          manifest = plus.runtime.manifest;
          console.log('manifest:', manifest);
          console.log('manifest类型:', typeof manifest);
        } catch (e) {
          console.log('获取manifest失败:', e);
        }
        
        // 尝试从manifest获取版本信息
        if (manifest) {
          // 尝试从不同位置获取版本信息
          let version = '1.0.0';
          let versionCode = 100;
          
          // 首先尝试根级别
          if (manifest.versionName) {
            version = manifest.versionName;
            console.log('从manifest根级别获取versionName:', version);
          }
          // 尝试从package节点获取
          else if (manifest.package && manifest.package.versionName) {
            version = manifest.package.versionName;
            console.log('从manifest.package获取versionName:', version);
          }
          // 尝试从version节点获取
          else if (manifest.version && manifest.version.name) {
            version = manifest.version.name;
            console.log('从manifest.version获取versionName:', version);
          }
          
          // 版本号获取
          if (manifest.versionCode) {
            versionCode = manifest.versionCode;
            console.log('从manifest根级别获取versionCode:', versionCode);
          }
          // 尝试从package节点获取
          else if (manifest.package && manifest.package.versionCode) {
            versionCode = manifest.package.versionCode;
            console.log('从manifest.package获取versionCode:', versionCode);
          }
          // 尝试从version节点获取
          else if (manifest.version && manifest.version.code) {
            versionCode = manifest.version.code;
            console.log('从manifest.version获取versionCode:', versionCode);
          }

          console.log('从manifest获取版本信息:', { version, versionCode });

          // 验证版本信息是否合理
          if (version && typeof version === 'string' && version.match(/^\d+\.\d+\.\d+$/)) {
            resolve({
              version,
              versionCode
            });
            return;
          } else {
            console.log('从manifest获取的版本信息不合理，尝试其他方法');
          }
        } else {
          console.log('manifest不存在，尝试其他方法');
        }
        
        // 尝试使用plus.runtime.getProperty获取版本信息
        try {
          // 确保plus.runtime.appid存在
          const appid = plus.runtime.appid || '__UNI__E3F4783'; // 使用manifest.json中的appid作为默认值
          console.log('尝试使用plus.runtime.getProperty，appid:', appid);
          
          plus.runtime.getProperty(appid, (widgetInfo) => {
            console.log('plus.runtime.getProperty获取的信息:', widgetInfo);
            if (widgetInfo && widgetInfo.version) {
              const version = widgetInfo.version;
              // 尝试获取版本号
              let versionCode = 100;
              try {
                // 强制清除manifest缓存，确保获取最新版本信息
                delete plus.runtime.manifest;
                const manifest = plus.runtime.manifest;
                if (manifest) {
                  if (manifest.versionCode) {
                    versionCode = manifest.versionCode;
                  } else if (manifest.package && manifest.package.versionCode) {
                    versionCode = manifest.package.versionCode;
                  } else if (manifest.version && manifest.version.code) {
                    versionCode = manifest.version.code;
                  }
                }
              } catch (e) {
                console.log('获取版本号失败:', e);
              }
              console.log('从plus.runtime.getProperty获取版本信息:', { version, versionCode });
              resolve({ version, versionCode });
              return;
            } else {
              // 如果所有方法都失败，使用默认值
              console.log('plus.runtime.getProperty获取失败，使用默认值');
              resolve({
                version: '1.0.1',
                versionCode: 100
              });
            }
          });
          // 防止回调不执行
          setTimeout(() => {
            console.log('plus.runtime.getProperty回调超时，使用默认值');
            resolve({
              version: '1.0.1',
              versionCode: 100
            });
          }, 1000);
          return;
        } catch (e) {
          console.log('plus.runtime.getProperty失败:', e);
        }
        
        // 尝试使用plus.runtime.version获取版本信息
        try {
          const version = plus.runtime.version;
          console.log('plus.runtime.version:', version);
          if (version) {
            // 尝试获取版本号
            let versionCode = 100;
            try {
              // 强制清除manifest缓存，确保获取最新版本信息
              delete plus.runtime.manifest;
              const manifest = plus.runtime.manifest;
              if (manifest) {
                if (manifest.versionCode) {
                  versionCode = manifest.versionCode;
                } else if (manifest.package && manifest.package.versionCode) {
                  versionCode = manifest.package.versionCode;
                } else if (manifest.version && manifest.version.code) {
                  versionCode = manifest.version.code;
                }
              }
            } catch (e) {
              console.log('获取版本号失败:', e);
            }
            console.log('从plus.runtime.version获取版本信息:', { version, versionCode });
            resolve({ version, versionCode });
            return;
          }
        } catch (e) {
          console.log('plus.runtime.version失败:', e);
        }
        
        // 如果所有方法都失败，使用默认值
        console.log('所有方法获取版本信息失败，使用默认值');
        resolve({
          version: '1.0.1',
          versionCode: 100
        });
      } catch (error) {
        console.error('获取版本信息失败:', error);
        // 失败时返回默认值
        resolve({
          version: '1.0.1',
          versionCode: 100
        });
      }
    } else {
      // 非APP环境，返回默认值
      resolve({
        version: '1.0.1',
        versionCode: 100
      });
    }
  });
}

/**
 * 版本管理类
 * 实现版本更新功能
 */
export class VersionManager {
  /**
   * 获取本地版本信息
   * @returns {Promise<Object>} 本地版本信息
   */
  async getLocalVersion() {
    try {
      // 优先使用getAppVersion()获取版本信息，确保与getAppVersion()保持一致
      const info = await getAppVersion();
      return {
        versionName: info.version,
        versionCode: info.versionCode
      };
    } catch (error) {
      console.error('获取本地版本失败:', error);
      // 失败时使用默认值
      return {
        versionName: '1.0.1',
        versionCode: 100
      };
    }
  }

  /**
   * 检查更新
   * @param {string} apiUrl - 版本检查接口URL
   * @returns {Promise<void>}
   */
  async check(apiUrl = 'https://api.example.com/version') {
    try {
      const local = await this.getLocalVersion();
      
      // 模拟服务器返回数据（实际项目中应替换为真实接口调用）
      const remote = this.getMockServerVersion();
      
      console.log('本地版本:', local);
      console.log('服务器版本:', remote);
      
      // 强制更新判断
      const needForce = local.versionCode < remote.minVersionCode;
      // 普通更新判断
      const needUpdate = local.versionCode < remote.versionCode;
      
      if (needUpdate) {
        this.showUpdateDialog(remote, needForce);
      } else {
        console.log('当前已是最新版本');
      }
    } catch (e) {
      console.error('检查更新失败:', e);
    }
  }

  /**
   * 获取模拟服务器版本数据
   * @returns {Object} 模拟的服务器版本数据
   */
  getMockServerVersion() {
    return {
      versionName: "1.3.0",
      versionCode: 10300,
      minVersionCode: 10200,
      downloadUrl: "https://example.com/app.apk",
      updateLog: "1. 修复已知问题\n2. 优化性能\n3. 添加新功能"
    };
  }

  /**
   * 显示更新弹窗
   * @param {Object} remote - 服务器版本信息
   * @param {boolean} isForce - 是否强制更新
   */
  showUpdateDialog(remote, isForce) {
    uni.showModal({
      title: `新版本 ${remote.versionName}`,
      content: remote.updateLog,
      showCancel: !isForce,
      cancelText: '暂不更新',
      confirmText: '立即更新',
      success: (res) => {
        if (res.confirm) {
          this.download(remote.downloadUrl);
        } else if (isForce) {
          // 强制更新时退出应用
          if (typeof plus !== 'undefined') {
            plus.runtime.quit();
          }
        }
      }
    });
  }

  /**
   * 下载更新
   * @param {string} url - 下载链接
   */
  download(url) {
    uni.showLoading({ title: '下载中...' });
    const task = uni.downloadFile({
      url,
      success: (res) => {
        if (res.statusCode === 200) {
          // 安装应用
          if (typeof plus !== 'undefined') {
            plus.runtime.install(res.tempFilePath, { force: true }, () => {
              console.log('安装成功');
              // 安装成功后重启应用
              plus.runtime.restart();
            }, (error) => {
              console.error('安装失败:', error);
              uni.showToast({ title: '安装失败', icon: 'none' });
            });
          } else {
            console.log('非APP环境，无法安装');
            uni.showToast({ title: '非APP环境，无法安装', icon: 'none' });
          }
        } else {
          console.error('下载失败，状态码:', res.statusCode);
          uni.showToast({ title: '下载失败', icon: 'none' });
        }
      },
      fail: (error) => {
        console.error('下载失败:', error);
        uni.showToast({ title: '下载失败', icon: 'none' });
      },
      complete: () => uni.hideLoading()
    });
    
    // 进度监听
    if (task) {
      task.onProgressUpdate((res) => {
        console.log('下载进度:', res.progress + '%');
      });
    }
  }
}

/**
 * 检查更新的便捷函数
 * @param {string} apiUrl - 版本检查接口URL
 * @returns {Promise<void>}
 */
export async function checkUpdate(apiUrl) {
  const versionManager = new VersionManager();
  await versionManager.check(apiUrl);
}
