const UPDATE_SERVER_URL = 'https://your-api-domain.com/api/check-update';

// 获取当前应用信息
function getAppInfo() {
  return {
    version: plus.runtime.version, // 应用版本号 如 "1.0.0"
    versionCode: plus.runtime.versionCode, // 应用版本号数字 如 100
    appid: plus.runtime.appid,
    platform: uni.getSystemInfoSync().platform // android/ios
  };
}

// 检查更新（主入口）
export function checkUpdate(showLoading = false) {
  if (showLoading) {
    uni.showLoading({ title: '检查更新中...', mask: true });
  }
  
  const appInfo = getAppInfo();
  
  uni.request({
    url: UPDATE_SERVER_URL,
    method: 'POST',
    data: {
      version: appInfo.version,
      versionCode: appInfo.versionCode,
      platform: appInfo.platform,
      appid: appInfo.appid
    },
    success: (res) => {
      if (res.data.code === 200) {
        const updateInfo = res.data.data;
        handleUpdateResult(updateInfo, appInfo);
      }
    },
    complete: () => {
      if (showLoading) uni.hideLoading();
    }
  });
}

// 处理更新结果
function handleUpdateResult(updateInfo, currentInfo) {
  // 版本比较
  if (compareVersion(updateInfo.version, currentInfo.version) <= 0) {
    console.log('当前已是最新版本');
    return;
  }
  
  // 判断更新类型
  if (updateInfo.updateType === 'wgt') {
    // 热更新
    showWgtUpdateDialog(updateInfo);
  } else {
    // 整包更新
    showAppUpdateDialog(updateInfo);
  }
}

// 版本号比较（支持 1.0.0 格式）
function compareVersion(v1, v2) {
  const arr1 = v1.split('.').map(Number);
  const arr2 = v2.split('.').map(Number);
  const len = Math.max(arr1.length, arr2.length);
  
  for (let i = 0; i < len; i++) {
    const num1 = arr1[i] || 0;
    const num2 = arr2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}

// 显示热更新对话框
function showWgtUpdateDialog(updateInfo) {
  const content = `发现新版本：${updateInfo.version}\n\n更新内容：\n${updateInfo.releaseNotes}`;
  
  uni.showModal({
    title: '发现新版本',
    content: content,
    showCancel: !updateInfo.forceUpdate,
    confirmText: '立即更新',
    cancelText: '稍后更新',
    success: (res) => {
      if (res.confirm) {
        downloadWgtPackage(updateInfo);
      } else if (updateInfo.forceUpdate) {
        // 强制更新时，用户取消则退出应用
        plus.runtime.quit();
      }
    }
  });
}

// 下载并安装WGT包
function downloadWgtPackage(updateInfo) {
  const downloadTask = uni.downloadFile({
    url: updateInfo.downloadUrl,
    success: (downloadRes) => {
      if (downloadRes.statusCode === 200) {
        installWgtPackage(downloadRes.tempFilePath, updateInfo);
      } else {
        uni.showToast({ title: '下载失败', icon: 'none' });
      }
    },
    fail: (err) => {
      console.error('下载失败:', err);
      uni.showToast({ title: '下载失败，请检查网络', icon: 'none' });
    }
  });
  
  // 显示下载进度
  downloadTask.onProgressUpdate((res) => {
    uni.showLoading({
      title: `下载中...${res.progress}%`,
      mask: true
    });
  });
}

// 安装WGT包
function installWgtPackage(filePath, updateInfo) {
  uni.hideLoading();
  
  plus.runtime.install(filePath, {
    force: false // 设置为true会强制安装，不比较版本号
  }, () => {
    // 安装成功
    uni.showModal({
      title: '更新完成',
      content: '新版本已准备好，是否立即重启应用？',
      showCancel: false,
      confirmText: '立即重启',
      success: () => {
        plus.runtime.restart(); // 重启应用
      }
    });
  }, (e) => {
    console.error('安装失败:', e);
    uni.showModal({
      title: '更新失败',
      content: '安装更新包失败，是否尝试整包更新？',
      success: (res) => {
        if (res.confirm) {
          // 切换到整包更新
          updateInfo.updateType = 'app';
          showAppUpdateDialog(updateInfo);
        }
      }
    });
  });
}

// 显示整包更新对话框
function showAppUpdateDialog(updateInfo) {
  const content = `发现新版本：${updateInfo.version}\n\n更新内容：\n${updateInfo.releaseNotes}\n\n注意：本次更新需要下载安装包`;
  
  uni.showModal({
    title: '发现新版本',
    content: content,
    showCancel: !updateInfo.forceUpdate,
    confirmText: '立即下载',
    cancelText: '稍后更新',
    success: (res) => {
      if (res.confirm) {
        downloadAppPackage(updateInfo);
      } else if (updateInfo.forceUpdate) {
        plus.runtime.quit();
      }
    }
  });
}

// 下载整包（APK/IPA）
function downloadAppPackage(updateInfo) {
  // iOS平台：直接跳转App Store
  if (uni.getSystemInfoSync().platform === 'ios') {
    plus.runtime.openURL(updateInfo.downloadUrl); // App Store链接
    return;
  }
  
  // Android平台：下载APK
  const downloadTask = uni.downloadFile({
    url: updateInfo.downloadUrl,
    success: (res) => {
      if (res.statusCode === 200) {
        installApk(res.tempFilePath);
      }
    }
  });
  
  // 进度提示
  downloadTask.onProgressUpdate((res) => {
    uni.showLoading({
      title: `下载中...${res.progress}%`,
      mask: true
    });
  });
}

// 安装APK（Android）
function installApk(filePath) {
  uni.hideLoading();
  
  // 使用系统方式安装
  plus.runtime.install(filePath, {}, () => {
    console.log('安装成功');
  }, (e) => {
    uni.showToast({ title: '安装失败', icon: 'none' });
  });
}