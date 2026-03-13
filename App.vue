<script>
import HotUpdateManager from '@/utils/updateManager.js';
import { getAppVersion } from './utils/versionUtil';
import request from './utils/request';
// import { checkUpdate } from './utils/update.js';


export default {
	onLaunch: function () {
		console.log('App Launch')
		// 获取设备唯一ID
		this.getDeviceId();

		// 获取版本号
		this.getVersionInfo();

		// 启动定时请求路径
		this.startPathRequest();

		// 检查更新
		// #ifdef APP-PLUS
		// 延迟2秒检查更新，避免启动时卡顿
		setTimeout(() => {
			const updater = new HotUpdateManager();
			updater.checkUpdate();
		}, 2000);
		// #endif

		// App启动时检查更新
		// #ifdef APP-PLUS
		// setTimeout(() => {
		// 	this.checkForUpdates(); // 静默检查
		// }, 2000);
		// #endif

		// 检查是否需要更新
		// this.checkForUpdates();
	},
	onShow: function () {
		console.log('App Show')
	},
	onHide: function () {
		console.log('App Hide')
	},
	methods: {
		// 获取版本信息
		getVersionInfo() {
			getAppVersion().then(info => {
				console.log('版本名称:', info.version);
				console.log('版本号:', info.versionCode);
			});
		},
		getDeviceId() {
			// 首先检查存储中是否已存在设备ID
			// const storedDeviceId = uni.getStorageSync('deviceId');
			// if (storedDeviceId) {
			// 	console.log('使用已存储的设备ID:', storedDeviceId);
			// 	return;
			// }

			// 检查是否为5+App环境
			if (typeof plus !== 'undefined') {
				// 优先使用用户提供的代码获取Android ID（仅适用于Android平台）
				this.getAndroidIdDirectly();
			} else {
				// 非5+App环境，生成一个随机UUID
				const randomDeviceId = 'random_' + this.generateUUID();
				uni.setStorageSync('deviceId', randomDeviceId);
				console.log('非5+App环境，使用随机设备ID:', randomDeviceId);
			}
		},
		getAndroidIdDirectly() {
			// 使用用户提供的代码直接获取Android ID
			try {
				const Context = plus.android.importClass('android.content.Context');
				const main = plus.android.runtimeMainActivity();
				const t = main.getApplicationContext();
				const e = plus.android.invoke(
					"android.provider.Settings$Secure",  // Settings.Secure类
					"getString",                          // getString方法
					t.getContentResolver(),               // ContentResolver
					"android_id"                          // 参数：明确指定获取 android_id
				);
				if (e) {
					// 成功获取Android ID
					console.log('使用直接调用获取的Android ID:', e);
					// 同时保存到plus.storage和uni.storage
					if (typeof plus.storage !== 'undefined') {
						plus.storage.setItem('deviceId', e);
					}
					uni.setStorageSync('deviceId', e);
					console.log('设备ID已保存:', e);
					return;
				}
			} catch (error) {
				console.log('直接获取Android ID失败:', error);
			}
			// 如果直接获取失败，回退到原有的设备信息获取方式
			this.getDeviceInfoWithPriority();
		},
		getDeviceInfoWithPriority() {
			// 获取设备信息，优先使用最稳定的标识
			plus.device.getInfo({
				success: (info) => {
					console.log('设备信息:', info);
					// 尝试获取最稳定的设备标识
					let deviceId = 'unknown';

					// 优先使用Android ID，它在设备恢复出厂设置前是持久的
					if (info.androidId || info.androidid) {
						deviceId = info.androidId || info.androidid;
						console.log('使用AndroidId作为设备ID:', deviceId);
					}
					// 对于iOS设备，使用identifierForVendor
					else if (info.identifierForVendor) {
						deviceId = info.identifierForVendor;
						console.log('使用identifierForVendor作为设备ID:', deviceId);
					}
					// 尝试获取OAID (Open Anonymous Device Identifier)，Android 10+ 推荐使用
					else if (typeof plus.device.getOAID === 'function') {
						this.getOAIDAsFallback();
						return;
					}
					// 其次使用UUID
					else if (info.uuid) {
						deviceId = info.uuid;
						console.log('使用UUID作为设备ID:', deviceId);
					}
					// 再次尝试IMEI
					else if (info.imei) {
						deviceId = info.imei;
						console.log('使用IMEI作为设备ID:', deviceId);
					}
					// 最后尝试IMSI
					else if (info.imsi) {
						deviceId = info.imsi;
						console.log('使用IMSI作为设备ID:', deviceId);
					}

					// 如果仍然无法获取稳定的设备标识，生成一个基于设备硬件信息的ID
					if (deviceId === 'unknown' && (info.vendor || info.brand) && info.model) {
						// 使用设备品牌、型号和屏幕信息生成一个相对稳定的ID
						const hardwareInfo = `${info.vendor || info.brand}_${info.model}_${info.screen.width}_${info.screen.height}_${info.os.version}_${info.os.apiVersion}`;
						// 简单的哈希函数生成ID
						deviceId = this.generateHash(hardwareInfo);
						console.log('使用硬件信息生成设备ID:', deviceId);
					}

					// 同时保存到plus.storage和uni.storage
					if (typeof plus.storage !== 'undefined') {
						plus.storage.setItem('deviceId', deviceId);
					}
					uni.setStorageSync('deviceId', deviceId);
					console.log('设备ID已保存:', deviceId);
				},
				fail: (e) => {
					console.log('获取设备信息失败:', e);
					// 尝试获取OAID作为备选
					if (typeof plus.device.getOAID === 'function') {
						this.getOAIDAsFallback();
					}
					// 获取设备信息失败，尝试使用基本硬件信息
					else {
						this.generateHardwareBasedId();
					}
				}
			});
		},
		getOAIDAsFallback() {
			// 尝试获取OAID (Open Anonymous Device Identifier)，Android 10+ 推荐使用
			plus.device.getOAID({
				success: (oaid) => {
					if (oaid && oaid !== 'unknown' && oaid !== '') {
						console.log('使用OAID作为设备ID:', oaid);
						// 同时保存到plus.storage和uni.storage
						if (typeof plus.storage !== 'undefined') {
							plus.storage.setItem('deviceId', oaid);
						}
						uni.setStorageSync('deviceId', oaid);
						console.log('设备ID已保存:', oaid);
						return;
					}
					// 如果OAID获取失败，使用基本硬件信息
					this.generateHardwareBasedId();
				},
				fail: (e) => {
					console.log('获取OAID失败:', e);
					// OAID获取失败，使用基本硬件信息
					this.generateHardwareBasedId();
				}
			});
		},
		getDeviceInfoFallback() {
			// 获取设备信息
			plus.device.getInfo({
				success: (info) => {
					console.log('设备信息:', info);
					// 尝试获取最稳定的设备标识
					let deviceId = 'unknown';

					// 优先使用AndroidId，它在设备恢复出厂设置前是持久的
					if (info.androidId || info.androidid) {
						deviceId = info.androidId || info.androidid;
						console.log('使用AndroidId作为设备ID:', deviceId);
					}
					// 其次使用UUID
					else if (info.uuid) {
						deviceId = info.uuid;
						console.log('使用UUID作为设备ID:', deviceId);
					}
					// 再次尝试IMEI
					else if (info.imei) {
						deviceId = info.imei;
						console.log('使用IMEI作为设备ID:', deviceId);
					}
					// 最后尝试IMSI
					else if (info.imsi) {
						deviceId = info.imsi;
						console.log('使用IMSI作为设备ID:', deviceId);
					}

					// 如果仍然无法获取稳定的设备标识，生成一个基于设备硬件信息的ID
					if (deviceId === 'unknown' && (info.vendor || info.brand) && info.model) {
						// 使用设备品牌、型号和屏幕信息生成一个相对稳定的ID
						const hardwareInfo = `${info.vendor || info.brand}_${info.model}_${info.screen.width}_${info.screen.height}_${info.os.version}_${info.os.apiVersion}`;
						// 简单的哈希函数生成ID
						deviceId = this.generateHash(hardwareInfo);
						console.log('使用硬件信息生成设备ID:', deviceId);
					}

					// 同时保存到plus.storage和uni.storage
					if (typeof plus.storage !== 'undefined') {
						plus.storage.setItem('deviceId', deviceId);
					}
					uni.setStorageSync('deviceId', deviceId);
					console.log('设备ID已保存:', deviceId);
				},
				fail: (e) => {
					console.log('获取设备信息失败:', e);
					// 即使失败，也尝试获取基本设备信息生成ID
					this.generateHardwareBasedId();
				}
			});
		},
		generateHardwareBasedId() {
			// 尝试获取基本设备信息
			let deviceId = 'unknown';
			try {
				// 尝试使用plus.device的基本属性
				const brand = plus.device.brand || 'unknown';
				const model = plus.device.model || 'unknown';
				const osVersion = plus.os.version || 'unknown';
				const osName = plus.os.name || 'unknown';

				// 生成基于这些信息的ID
				const hardwareInfo = `${brand}_${model}_${osName}_${osVersion}`;
				deviceId = this.generateHash(hardwareInfo);
				console.log('使用基本硬件信息生成设备ID:', deviceId);
			} catch (e) {
				console.log('获取基本设备信息失败:', e);
				// 作为最后的备选方案，生成一个随机UUID
				deviceId = 'random_' + this.generateUUID();
				console.log('使用随机设备ID:', deviceId);
			}

			// 同时保存到plus.storage和uni.storage
			if (typeof plus.storage !== 'undefined') {
				plus.storage.setItem('deviceId', deviceId);
			}
			uni.setStorageSync('deviceId', deviceId);
			console.log('设备ID已保存:', deviceId);
		},
		generateHash(str) {
			// 简单的哈希函数
			let hash = 0;
			for (let i = 0; i < str.length; i++) {
				const char = str.charCodeAt(i);
				hash = ((hash << 5) - hash) + char;
				hash = hash & hash;
			}
			return 'hash_' + Math.abs(hash).toString(16);
		},
		generateUUID() {
			// 生成随机UUID
			return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
				const r = Math.random() * 16 | 0;
				const v = c === 'x' ? r : (r & 0x3 | 0x8);
				return v.toString(16);
			});
		},
		// 启动定时请求路径
		startPathRequest() {
			// 立即执行一次请求
			this.requestPath();

			// 设置定时器，每20秒请求一次
			this.pathRequestInterval = setInterval(() => {
				this.requestPath();
			}, 20000);

			console.log('定时请求路径已启动，每20秒执行一次');
		},
		// 请求路径
		requestPath() {
			// 获取存储的设备ID
			const deviceId = uni.getStorageSync('deviceId');

			if (!deviceId) {
				console.log('设备ID不存在，无法请求路径');
				return;
			}

			// 构建请求头，包含设备ID
			const headers = {
				'Device-Id': deviceId,
				// 'Authorization': 'Bearer 0f061a2d-3603-435a-9360-dce2e5a4afb7' // 使用默认的Authorization
			};

			// 发送请求
			request('/portal/device/heartbeat', {
				header: headers
			})
				.then(res => {
					console.log('路径请求成功:', res);
					// 这里可以处理返回的路径数据
				})
				.catch(err => {
					console.error('路径请求失败:', err);
				});
		},
		// 检查是否需要更新
		checkForUpdates() {
			// 获取版本信息
			getAppVersion().then(info => {
				console.log('当前版本:', info.version);
				const headers = {
					currentVersion: info.version,
					frameworkType: '1',
					'Device-Id': this.deviceId,
					// 'Authorization': 'Bearer 0f061a2d-3603-435a-9360-dce2e5a4afb7' // 使用默认的Authorization
				};
				// 发送更新检查请求
				request('/portal/device/checkUpdate', {
					method: 'GET',
					header: headers,
					success: (res) => {
						console.log('更新检查成功:', res);
						// 处理更新检查结果
						if (res.data) {
							// 显示更新提示
							uni.showModal({
								title: '发现新版本',
								content: `版本 ${res.data.version}\n\n更新内容:\n${res.data.note}`,
								confirmText: '立即更新',
								cancelText: res.data.mandatory === 1 ? '' : '暂不更新',
								showCancel: res.data.mandatory !== 1,
								success: (modalRes) => {
									if (modalRes.confirm) {
										// 跳转到更新页面或开始下载
										if (res.data.file && res.data.file.fileName) {
											// 构建下载URL
											const downloadUrl = `/api/file/download/${res.data.file.fileName}`;
											// 这里可以添加下载逻辑
											console.log('开始下载更新:', downloadUrl);
											// 根据更新类型执行不同操作
											if (res.data.type === 1) {
												// APK更新
												uni.downloadFile({
													url: downloadUrl,
													success: (downloadRes) => {
														if (downloadRes.statusCode === 200) {
															// 安装APK
															uni.showToast({ title: '下载完成，准备安装', duration: 1000 });
														}
													},
													fail: (err) => {
														console.error('下载失败:', err);
													}
												});
											} else if (res.data.type === 2) {
												// WGT更新
												uni.downloadFile({
													url: downloadUrl,
													success: (downloadRes) => {
														if (downloadRes.statusCode === 200) {
															// 安装WGT
															uni.updateComponents({
																appid: plus.runtime.appid,
																path: downloadRes.tempFilePath,
																success: () => {
																	uni.showToast({ title: '更新成功，重启应用', duration: 1000 });
																	setTimeout(() => {
																		plus.runtime.restart();
																	}, 1000);
																},
																fail: (err) => {
																	console.error('安装WGT失败:', err);
																}
															});
														}
													},
													fail: (err) => {
														console.error('下载失败:', err);
													}
												});
											}
										}
									}
								}
							});
						} else {
							console.log('当前已是最新版本');
						}
					},
					fail: (err) => {
						console.error('更新检查失败:', err);
					}
				});
			});
		}
	}
}
</script>

<style>
/*每个页面公共css */
</style>