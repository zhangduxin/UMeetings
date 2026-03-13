import request from './request';
import { getAppVersion } from './versionUtil';

export default class HotUpdateManager {

  constructor() {

    this.serverUrl = '/portal/device/checkUpdate';
    this.downloadUrl = 'http://115.190.255.36:9090/paperless/file/';
  }

     
  // 格式化版本号为 x.x.x 格式
  formatVersion(version) {
    const parts = version.split('.');
    while (parts.length < 3) {
      parts.push('0');
    }
    // 确保每段数字不超过 100
    return parts.map(part => Math.min(parseInt(part) || 0, 100)).join('.');
  }

  // 格式化文件大小
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // 比较版本号
  compareVersion(version1, version2) {
    const v1 = version1.split('.').map(Number);
    const v2 = version2.split('.').map(Number);
    for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
      const num1 = v1[i] || 0;
      const num2 = v2[i] || 0;
      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }
    return 0;
  }

  // 检查更新

  async checkUpdate() {

    try {

      // 1. 获取当前版本
      let appVersion;
      let localVersionCode;
      // 优先使用本地存储的版本信息
      const storedVersion = uni.getStorageSync('appVersion');
      const storedVersionCode = uni.getStorageSync('appVersionCode');
      if (storedVersion) {
        appVersion = storedVersion;
        localVersionCode = storedVersionCode || 0;
      } else {
        const info = await getAppVersion();
        appVersion = info.version;
        localVersionCode = info.versionCode;
      }
      const formattedVersion = this.formatVersion(appVersion);

      // 2. 请求服务器最新版本
      let serverData;
      try {
        const server = await request({
          url: this.serverUrl,
          method: 'GET',
          header: { 
            currentVersion: formattedVersion, 
            frameworkType: '1' 
          }
        });
        
        // 处理服务器响应格式，按照API规范解析
        if (server.data.meta && server.data.meta.code != 1) {
          console.warn('服务器返回错误:', server.data.meta.message);
          return null;
        }
        
        // 从服务器响应中提取数据，处理不同的数据结构
        serverData = server.data.data || server.data;
        
        // 已是最新版本或数据不存在
        if (serverData === null || serverData === undefined) {
          console.log('已是最新版本');
          return null;
        }
        
        if (!serverData.version) {
          console.warn('服务器返回数据格式不正确，缺少版本信息');
          return null;
        }
        
        // 比较版本号，只有服务器版本高于本地版本才显示更新弹窗
        const compareResult = this.compareVersion(serverData.version, appVersion);
        if (compareResult > 0) {
          console.log('服务器返回了更新数据，需要更新');
          this.showUpdateDialog(serverData);
          return serverData;
        } else {
          console.log('当前已是最新版本，无需更新');
          return null;
        }
      } catch (networkError) {
        console.warn('网络请求失败，跳过更新检查:', networkError);
        return null;
      }

    } catch (e) {

      console.error('检查更新失败:', e);
      return null;

    }

  }

  // 显示更新弹窗

  showUpdateDialog(server) {

    const isForce = server.mandatory;
    // const isWgt = server.type ==2; // 2=wgt 1=apk
    let isWgt;
    if(server.type ==2){
      isWgt = true;
    }else{
      isWgt = false;
    }

    // 处理 server.note 可能是数组的情况
    let noteContent = '';
    if (Array.isArray(server.note)) {
      // 如果是数组，转换为列表形式
      noteContent = server.note.map((item, index) => `${index + 1}. ${item}`).join('\n');
    } else {
      // 如果是字符串，保持原样
      noteContent = server.note || '';
    }

    uni.showModal({

      title: '发现新版本 ' + (server.version || ''),

      content: '\n' + noteContent + '\n\n' + (isWgt ? '本次更新无需重新安装\n' : '请下载并安装新版本\n') + '\n',

      showCancel: true, // 始终显示取消按钮
      confirmText: '立即更新',
      cancelText: '稍后',

      success: (res) => {

        if (res.confirm) {
          if (isWgt) {
            if (server.file && server.file.fileName) {
              const wgtUrl = this.getFileUrl(server.file.fileName);
              this.downloadWgt(wgtUrl, false, server.version, server.versionCode || 100);
            } else {
              console.error('服务器返回数据格式不正确，缺少文件信息');
              uni.showToast({ title: '更新失败', icon: 'none' });
            }
          } else {
            if (server.file && server.file.fileName) {
              const pkgUrl = this.getFileUrl(server.file.fileName);
              this.downloadPkg(pkgUrl, server.version, server.versionCode || 100);
            } else {
              console.error('服务器返回数据格式不正确，缺少文件信息');
              uni.showToast({ title: '更新失败', icon: 'none' });
            }
          }

        } else {
          // 点击稍后，不退出程序，继续正常使用
          console.log('用户选择稍后更新');
        }

      }

    });

  }
  
  // 根据文件名构建完整的文件URL
  getFileUrl(fileName) {
    // 根据实际项目配置构建文件下载URL
    return `${this.downloadUrl}${fileName}`;
  }

  // 下载并安装 WGT 包

  downloadWgt(wgtUrl, silent = false, serverVersion = '', serverVersionCode = 100) {

    if (!silent) {
      uni.showLoading({ title: '更新中...', mask: true });
    }

    const downloadTask = uni.downloadFile({

      url: wgtUrl,

      success: (res) => {
        if (res.statusCode == 200) {
          if (silent) {
            // 静默下载，保存到本地
            uni.setStorageSync('pendingUpdate', res.tempFilePath);
            uni.setStorageSync('pendingUpdateVersion', serverVersion);
            uni.setStorageSync('pendingUpdateVersionCode', serverVersionCode);
            console.log('静默更新下载完成，将在下次启动时安装');
          } else {
            this.installWgt(res.tempFilePath, serverVersion, serverVersionCode);
          }

        } else {
          if (!silent) {
            uni.showToast({ title: '下载失败', icon: 'none' });
          }

        }

      },
      fail: (err) => {
        console.error('下载失败:', err);
        if (!silent) {
          uni.showToast({ title: '网络错误', icon: 'none' });
        }
      },
      complete: () => {
        if (!silent) {
          uni.hideLoading();
        }
      }

    });

    // 进度监听
    downloadTask.onProgressUpdate((res) => {
      console.log(`下载进度：${res.progress}%`);
    });

  }




  // 安装 WGT 包

  installWgt(filePath, serverVersion = '', serverVersionCode = 100) {

    plus.runtime.install(filePath, {

      force: true  // 强制安装，不比较版本号

    }, () => {

      // 安装成功后，直接使用服务器返回的版本信息更新本地存储
      if (serverVersion) {
        console.log('使用服务器返回的版本信息更新本地存储:', serverVersion);
        uni.setStorageSync('appVersion', serverVersion);
        // 同时更新版本号存储
        uni.setStorageSync('appVersionCode', serverVersionCode || 100);
      } else {
        // 如果没有服务器版本信息，尝试刷新版本信息并保存
        if (typeof plus !== 'undefined') {
          // 清除可能的版本缓存
          try {
            // 强制重新加载manifest
            delete plus.runtime.manifest;
            // 尝试重新获取manifest
            const freshManifest = plus.runtime.manifest;
            console.log('安装成功后刷新的manifest:', freshManifest);
            
            // 尝试使用plus.runtime.getProperty获取最新版本信息
            const appid = plus.runtime.appid || '__UNI__E3F4783';
            plus.runtime.getProperty(appid, (widgetInfo) => {
              console.log('安装成功后获取的widgetInfo:', widgetInfo);
              if (widgetInfo && widgetInfo.version) {
                console.log('最新版本信息:', widgetInfo.version);
                // 保存最新版本信息到本地存储
                uni.setStorageSync('appVersion', widgetInfo.version);
                // 尝试获取并保存版本号
                if (widgetInfo.versionCode) {
                  uni.setStorageSync('appVersionCode', widgetInfo.versionCode);
                }
              }
            });
            
            // 尝试使用uni.getAppBaseInfo()获取最新版本信息
            try {
              const appInfo = uni.getAppBaseInfo();
              console.log('安装成功后获取的appInfo:', appInfo);
              if (appInfo && appInfo.appWgtVersion) {
                console.log('最新appWgtVersion:', appInfo.appWgtVersion);
                // 保存最新版本信息到本地存储
                uni.setStorageSync('appVersion', appInfo.appWgtVersion);
                // 尝试获取并保存版本号
                if (appInfo.appVersionCode) {
                  uni.setStorageSync('appVersionCode', parseInt(appInfo.appVersionCode));
                }
              }
            } catch (e) {
              console.log('获取appBaseInfo失败:', e);
            }
            
          } catch (e) {
            console.log('刷新版本信息失败:', e);
          }
        }
      }

      uni.showModal({

        title: '更新完成',

        content: '应用已成功更新\n\n新功能已就绪\n\n是否立即重启应用？',
        confirmText: '立即重启',
        cancelText: '稍后',

        success: (res) => {

          if (res.confirm) {

            plus.runtime.restart(); // 重启应用

          }

        }

      });

    }, (e) => {

      console.error('安装失败:', e);

      uni.showToast({ title: '安装失败，请重试', icon: 'none' });

    });

  }

  // 整包更新（APK/IPA）

  async downloadPkg(pkgUrl, serverVersion = '', serverVersionCode = 100) {

    // Android：直接下载安装

    // iOS：跳转 App Store

    if (plus.os.name === 'Android') {
      // 检查网络状态
      try {
        const networkType = await uni.getNetworkType();
        if (networkType.networkType === 'none') {
          uni.showToast({ title: '网络未连接，请检查网络设置', icon: 'none' });
          return;
        }
      } catch (error) {
        console.error('获取网络状态失败:', error);
      }

      // 创建自定义进度条弹窗
      let progressDialog = null;
      let progressBarWidth = 0;
      let downloadTask = null; // 提前声明，避免作用域问题
      
      // 计算屏幕宽度，用于进度条
      const { windowWidth } = uni.getSystemInfoSync();
      const progressBarMaxWidth = windowWidth - 60; // 左右各留30px边距
      
      // 进度对话框已在上面声明
      
      // 在原生环境下使用 plus.nativeUI 创建进度对话框
      if (typeof plus !== 'undefined') {
        progressDialog = plus.nativeUI.showWaiting('正在下载安装包...', {
          back: 'none',
          width: '40%',
          height: '140px',
          style: 'black',
          color: '#ffffff',
          textalign: 'center',
          padding: '15px',
          margin: '0px',
          opacity: 0.95,
          round: '10px'
        });
      } else {
        // 在H5环境下使用简单的提示
        uni.showLoading({
          title: '正在下载安装包...',
          mask: true
        });
      }

      downloadTask = uni.downloadFile({

        url: pkgUrl,

        success: (res) => {

          if (res.statusCode == 200) {
            // 关闭进度对话框
            if (progressDialog) {
              progressDialog.close();
            } else {
              uni.hideLoading();
            }
            // 关闭H5环境下的自定义弹窗
            if (typeof document !== 'undefined') {
              const dialog = document.getElementById('updateDialog');
              if (dialog && dialog.parentNode) {
                dialog.parentNode.removeChild(dialog);
              }
            }
            uni.showToast({ title: '开始安装...', icon: 'none' });
            plus.runtime.install(res.tempFilePath, {
              force: true  // 强制安装，不比较版本号
            }, () => {
              // 安装成功后，更新本地存储的版本信息
              if (serverVersion) {
                console.log('APK安装成功，更新本地存储的版本信息:', serverVersion);
                uni.setStorageSync('appVersion', serverVersion);
                // 同时更新版本号存储
                uni.setStorageSync('appVersionCode', serverVersionCode || 100);
              }
              // 安装成功后提示用户
              uni.showModal({
                title: '更新完成',
                content: '应用已成功更新\n\n新功能已就绪\n\n是否立即重启应用？',
                confirmText: '立即重启',
                cancelText: '稍后',
                success: (res) => {
                  if (res.confirm) {
                    plus.runtime.restart(); // 重启应用
                  }
                }
              });
            }, (e) => {
              console.error('安装失败:', e);
              uni.hideToast();
              uni.showToast({ title: '安装失败，请重试', icon: 'none' });
            });
          } else {
            // 关闭进度对话框
            if (progressDialog) {
              progressDialog.close();
            } else {
              uni.hideLoading();
            }
            // 关闭H5环境下的自定义弹窗
            if (typeof document !== 'undefined') {
              const dialog = document.getElementById('updateDialog');
              if (dialog && dialog.parentNode) {
                dialog.parentNode.removeChild(dialog);
              }
            }
            uni.showToast({ title: `下载失败：HTTP ${res.statusCode}`, icon: 'none' });
          }

        },
        fail: (err) => {
          console.error('下载失败:', err);
          // 关闭进度对话框
          if (progressDialog) {
            progressDialog.close();
          } else {
            uni.hideLoading();
          }
          // 关闭H5环境下的自定义弹窗
          if (typeof document !== 'undefined') {
            const dialog = document.getElementById('updateDialog');
            if (dialog && dialog.parentNode) {
              dialog.parentNode.removeChild(dialog);
            }
          }
          let errorMessage = '网络错误';
          if (err.statusCode) {
            errorMessage = `下载失败：HTTP ${err.statusCode}`;
          } else if (err.errType === 'timeout') {
            errorMessage = '下载超时，请检查网络';
          } else if (err.errMsg) {
            errorMessage = `下载失败：${err.errMsg}`;
          }
          uni.showToast({ title: errorMessage, icon: 'none' });
        },
        complete: () => {
          // 关闭进度对话框
          if (progressDialog) {
            progressDialog.close();
          } else {
            uni.hideLoading();
          }
          // 关闭H5环境下的自定义弹窗
          if (typeof document !== 'undefined') {
            const dialog = document.getElementById('updateDialog');
            if (dialog && dialog.parentNode) {
              dialog.parentNode.removeChild(dialog);
            }
          }
        }

      });

      // 进度监听
      let lastUpdateTime = 0;
      let lastProgress = -1; // 初始值设为-1，确保第一次更新
      let lastTotalBytesWritten = 0;
      const updateInterval = 500; // 500ms更新一次，避免闪烁
      downloadTask.onProgressUpdate((res) => {
        console.log(`下载进度：${res.progress}%`);
        const now = Date.now();
        if (now - lastUpdateTime > updateInterval && res.progress !== lastProgress) {
          // 计算下载速度
          const bytesWritten = res.totalBytesWritten;
          const timeElapsed = (now - lastUpdateTime) / 1000; // 转换为秒
          const bytesPerSecond = (bytesWritten - lastTotalBytesWritten) / timeElapsed;
          const speed = this.formatFileSize(bytesPerSecond) + '/s';
          
          // 格式化文件大小
          const totalSize = this.formatFileSize(res.totalBytesExpectedToWrite);
          const downloadedSize = this.formatFileSize(bytesWritten);
          
          // 更新进度信息
          const progressInfo = `${res.progress}%\n${downloadedSize}/${totalSize}\n${speed}`;
          
          // 在原生环境下更新进度对话框
          if (progressDialog) {
            progressDialog.setTitle(`正在下载安装包...\n${progressInfo}`);
          }
          
          // 在H5环境下更新DOM
          if (typeof document !== 'undefined') {
            const progressBar = document.getElementById('progressBar');
            const progressInfoEl = document.getElementById('progressInfo');
            if (progressBar) {
              progressBar.style.width = res.progress + '%';
            }
            if (progressInfoEl) {
              progressInfoEl.textContent = progressInfo;
            }
          }
          
          lastUpdateTime = now;
          lastProgress = res.progress;
          lastTotalBytesWritten = bytesWritten;
        }
      });

    } else {

      // iOS 跳转 App Store
      uni.showToast({ title: '跳转到 App Store...', icon: 'none' });
      plus.runtime.openURL(pkgUrl);

    }

  }

  // 后台静默更新（可选）
  async silentUpdate() {
    try {
      // 优先使用本地存储的版本信息
      let appVersion;
      const storedVersion = uni.getStorageSync('appVersion');
      if (storedVersion) {
        appVersion = storedVersion;
      } else {
        const info = await getAppVersion();
        appVersion = info.version;
      }
      const formattedVersion = this.formatVersion(appVersion);
      const server = await request1({
        url: this.serverUrl,
        method: 'GET',
        header: { 
          currentVersion: formattedVersion, 
          frameworkType: '1' 
        }
      });
      
      // 处理服务器响应格式，按照API规范解析
      if (server.data.meta && server.data.meta.code !== 1) {
        console.warn('服务器返回错误:', server.data.meta.message);
        return null;
      }
      
      // 从服务器响应中提取数据，处理不同的数据结构
      const serverData = server.data.data || server.data;
      
      // 已是最新版本或数据不存在
      if (serverData === null || serverData === undefined) {
        console.log('已是最新版本');
        return null;
      }
      
      if (!serverData.version) {
        console.error('服务器返回数据格式不正确，缺少版本信息');
        return null;
      }
      
      // 服务器返回了版本信息，说明需要更新
      if (serverData.type == 2 && serverData.file && serverData.file.fileName) {
        // 可以使用热更新且是wgt类型
        const networkType = uni.getNetworkType();
        if (networkType === 'wifi') {
          const wgtUrl = this.getFileUrl(serverData.file.fileName);
          this.downloadWgt(wgtUrl, true, serverData.version, serverData.versionCode || 100); // 静默下载
        }
      }
      return serverData;
    } catch (e) {
      console.error('静默更新失败:', e);
      return null;
    }
  }

  // 应用启动时检查待安装更新
  checkPendingUpdate() {
    const pending = uni.getStorageSync('pendingUpdate');
    const pendingVersion = uni.getStorageSync('pendingUpdateVersion');
    const pendingVersionCode = uni.getStorageSync('pendingUpdateVersionCode');
    if (pending) {
      this.installWgt(pending, pendingVersion, pendingVersionCode || 100);
      uni.removeStorageSync('pendingUpdate');
      uni.removeStorageSync('pendingUpdateVersion');
      uni.removeStorageSync('pendingUpdateVersionCode');
    }
  }

}