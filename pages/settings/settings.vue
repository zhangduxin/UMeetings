<template>
  <view class="container">
    <button @click="checkUpdate">检查更新</button>
    <text>当前版本：{{ currentVersion }}</text>
  </view>
</template>

<script>
// import HotUpdateManager from '@/utils/updateManager.js';

export default {
  data() {
    return {
      currentVersion: ''
    };
  },
  onLoad() {
    // #ifdef APP-PLUS
    this.currentVersion = plus.runtime.version;
    // #endif
  },
  methods: {
    // checkUpdate() {
    //   uni.showLoading({ title: '检查中...' });
    //   const updater = new HotUpdateManager();
    //   updater.checkUpdate().finally(() => {
    //     uni.hideLoading();
    //   });
    // }
  }
};
</script>

<style scoped>
.container {
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

button {
  width: 200px;
  height: 40px;
  background-color: #007AFF;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 16px;
}

text {
  font-size: 14px;
  color: #666;
}
</style>