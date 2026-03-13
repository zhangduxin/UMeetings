import App from './App'
import { getAppVersion } from './utils/versionUtil'
import HotUpdateManager from './utils/updateManager'

// #ifndef VUE3
import Vue from 'vue'
import './uni.promisify.adaptor'
Vue.config.productionTip = false
App.mpType = 'app'
const app = new Vue({
  ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
  const app = createSSRApp(App)
  return {
    app
  }
}
// #endif

// 全局注册 getAppVersion 函数
if (typeof uni !== 'undefined') {
  uni.getAppVersion = getAppVersion;
} else if (typeof global !== 'undefined') {
  global.getAppVersion = getAppVersion;
} else if (typeof window !== 'undefined') {
  window.getAppVersion = getAppVersion;
}

// 初始化热更新管理器
const updater = new HotUpdateManager();

// 启动时检查更新（延迟2秒，避免影响启动速度）
// setTimeout(() => {
//   updater.checkUpdate();
// }, 2000);

// 全局注册热更新管理器
if (typeof uni !== 'undefined') {
  uni.$updater = updater;
} else if (typeof global !== 'undefined') {
  global.$updater = updater;
} else if (typeof window !== 'undefined') {
  window.$updater = updater;
}
