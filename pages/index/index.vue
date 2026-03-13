<template>
	<view class="container">
		<!-- 顶部导航栏 -->
		<view class="top-nav">
			<view class="nav-title">无纸化会议</view>
			<view class="nav-actions">
				<view class="action-button" @click="getDeviceId">
					获取设备ID
				</view>
				<!-- <button @click="checkUpdate">检查更新</button> -->
				<!-- <view v-if="hasUpdateReminder" class="update-reminder" @click="showUpdateDialog">
				<view class="reminder-dot"></view>
				<text class="reminder-text">未读消息</text>
			</view> -->
				<!-- <view class="action-button" @click="testAppVersion">
				版本信息
			</view> -->
				<!-- <view class="action-button" @click="checkUpdate">
				检查更新
			</view> -->
			</view>
		</view>

		<!-- 会议分类标签 -->
		<view class="tab-container">
			<view v-for="(tab, index) in tabs" :key="index" class="tab-item" :class="{ active: activeTab === index }"
				@click="switchTab(index)">
				{{ tab.name }}
			</view>
		</view>

		<!-- 会议列表区域 -->
		<view class="meeting-list">
			<!-- <view class="list-header">
				<view class="list-title">{{ tabs[activeTab].name }}</view>
			</view> -->
			<scroll-view scroll-y="true" class="scroll-view" @scrolltolower="loadMore">
				<view v-if="meetings.length === 0" class="no-meeting">
					<view class="no-meeting-icon">
						<text class="icon">📋</text>
					</view>
					<text class="no-meeting-text">暂无会议</text>
				</view>
				<view v-else class="meeting-item" v-for="(meeting, index) in meetings" :key="index">
					<view :class="['meeting-status-badge', getMeetingStatus(meeting).class]">
						{{ getMeetingStatus(meeting).text }}
					</view>
					<view class="meeting-content">
						<view class="meeting-title">{{ meeting.title }}</view>
						<view class="meeting-time">
							<text class="time-icon">🕒</text>
							会议时间 {{ meeting.meetingStartTime }} - {{ meeting.meetingEndTime }}
						</view>
						<view class="meeting-info">
							<text class="info-text">创建人：{{ meeting.createUserName }}</text>
						</view>
					</view>
					<view class="meeting-action">
						<view class="action-button" @click="showMeetingDetail(meeting)">
							进入会议
						</view>
					</view>
				</view>
				<!-- 加载更多指示器 -->
				<view v-if="pagination.loading[activeTab]" class="loading-more">
					<view class="loading-spinner"></view>
					<text>加载中...</text>
				</view>
				<view v-else-if="!pagination.hasMore[activeTab] && meetings.length > 0" class="no-more">
					<text>没有更多数据了</text>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script>
import request from '../../utils/request';
// import HotUpdateManager from '@/utils/updateManager.js';
export default {
	data() {
		return {
			tabs: [
				{
					name: '党组、主席会议'
				},
				{
					name: '工作例会'
				},
				{
					name: '其他会议'
				}
			],
			activeTab: 0,
			meetings: [],
			allMeetings: [], // 存储所有标签页的会议数据
			totalMeetings: [0, 0, 0], // 存储每个标签页的总会议数
			pagination: {
				pageNum: [1, 1, 1], // 每个标签页的当前页码
				loading: [false, false, false], // 每个标签页的加载状态
				hasMore: [true, true, true] // 每个标签页是否有更多数据
			},
			deviceId: '', // 设备ID

		}
	},


	onLoad() {
		// 获取设备ID
		this.deviceId = uni.getStorageSync('deviceId') || '';
		// 实际项目中应从API获取
		this.loadMeetings();

		// 检查更新
		// this.checkUpdate();
	},


	methods: {

		switchTab(index) {
			this.activeTab = index;
			// 如果当前标签页没有数据，则加载第一页数据
			if (!this.allMeetings[index]) {
				this.pagination.pageNum[index] = 1;
				this.loadTabData(index, 1)
					.then(() => {
						this.meetings = this.allMeetings[index] || [];
					});
			} else {
				// 直接从allMeetings中获取当前标签页的数据
				this.meetings = this.allMeetings[index] || [];
			}
		},
		// 封装请求函数获取会议列表
		getMeetings(params, pageNum = 1) {
			// const deviceId = 'ded9cb13bea44569957c7911ed179ffe';
			return request('/portal/meetingInfo/portalList', {
				data: {
					pageNum,
					pageSize: 8,
					...params
				},
				header: {
					'Device-Id': this.deviceId
				}
			});
		},
		// 获取指定标签页的会议数据
		loadTabData(tabIndex, pageNum = 1) {
			// 映射 tabIndex 到 meetingType: 0->1, 1->2, 2->3
			const meetingType = tabIndex + 1;
			this.pagination.loading[tabIndex] = true;

			return this.getMeetings({ meetingType }, pageNum)
				.then(res => {
					if (res && res.data && res.data.rows) {
						// 存储总会议数
						this.totalMeetings[tabIndex] = res.data.total || 0;

						const formattedData = res.data.rows.map(item => ({
							id: item.id || item.meetingId, // 会议ID，兼容不同字段名
							title: item.name,
							meetingStartTime: item.meetingStartTime,
							meetingEndTime: item.meetingEndTime,
							meetingStatus: item.meetingStatus, // 会议状态
							createUserName: item.createUserName,
							createTime: item.createTime,
							content: item.content,
							meetingType: item.meetingType, // 会议类型：1党组、主席会议，2工作例会，3其他会议
							mainAgendaList: item.mainAgendaList || [],
							meetingAgendaFile: item.meetingAgendaFile
						}));

						// 如果是第一页，替换数据；否则追加数据
						if (pageNum === 1) {
							this.allMeetings[tabIndex] = formattedData;
						} else {
							if (!this.allMeetings[tabIndex]) {
								this.allMeetings[tabIndex] = [];
							}
							this.allMeetings[tabIndex] = [...this.allMeetings[tabIndex], ...formattedData];
						}

						// 判断是否还有更多数据：当前数据长度是否小于总会议数
						const currentLength = this.allMeetings[tabIndex].length;
						this.pagination.hasMore[tabIndex] = currentLength < this.totalMeetings[tabIndex];
					} else {
						if (pageNum === 1) {
							this.allMeetings[tabIndex] = [];
						}
						this.pagination.hasMore[tabIndex] = false;
					}

					return res;
				})
				.catch(err => {
					console.error(`获取标签页${tabIndex}会议数据失败:`, err);
					if (pageNum === 1) {
						this.allMeetings[tabIndex] = [];
					}
					return err;
				})
				.finally(() => {
					this.pagination.loading[tabIndex] = false;
				});
		},

		loadMeetings() {
			// 只获取当前标签页的数据
			const currentTab = this.activeTab;
			this.pagination.pageNum[currentTab] = 1; // 重置为第一页

			this.loadTabData(currentTab, 1)
				.then(() => {
					// 更新当前标签页的数据
					this.meetings = this.allMeetings[currentTab] || [];
				})
				.catch(err => {
					console.error('获取会议列表失败:', err);
					this.meetings = [];
					// 显示错误提示
					uni.showToast({
						title: '获取会议列表失败',
						icon: 'none'
					});
				});
		},
		// 跳转到会议详情页面
		navigateToDetail(meeting) {
			uni.navigateTo({
				url: `/pages/index/meeting-detail?id=${encodeURIComponent(meeting.id)}&title=${encodeURIComponent(meeting.title)}&meetingStartTime=${encodeURIComponent(meeting.meetingStartTime)}&meetingEndTime=${encodeURIComponent(meeting.meetingEndTime)}&createUserName=${encodeURIComponent(meeting.createUserName)}&content=${encodeURIComponent(meeting.content)}&meetingType=${encodeURIComponent(meeting.meetingType)}&meetingStatus=${encodeURIComponent(meeting.meetingStatus)}&mainAgendaList=${encodeURIComponent(JSON.stringify(meeting.mainAgendaList))}&meetingAgendaFile=${encodeURIComponent(JSON.stringify(meeting.meetingAgendaFile))}`
			});
		},
		// 根据会议状态字段获取会议状态
		getMeetingStatus(meeting) {
			const meetingStatus = meeting.meetingStatus;

			switch (meetingStatus) {
				case 0:
					return { status: 'pending', text: '未开始', class: 'pending' };
				case 1:
					return { status: 'ongoing', text: '会议中', class: 'ongoing' };
				case 2:
					return { status: 'ended', text: '会议结束', class: 'ended' };
				default:
					// 默认状态为未开始
					return { status: 'pending', text: '未开始', class: 'pending' };
			}
		},
		// 显示会议详情
		showMeetingDetail(meeting) {
			// 跳转到会议详情页面
			this.navigateToDetail(meeting);
		},

		// 加载更多数据
		loadMore() {
			const currentTab = this.activeTab;
			const nextPage = this.pagination.pageNum[currentTab] + 1;

			this.pagination.pageNum[currentTab] = nextPage;
			this.loadTabData(currentTab, nextPage)
				.then(() => {
					// 更新当前标签页的数据
					this.meetings = this.allMeetings[currentTab] || [];
				})
				.catch(err => {
					console.error('加载更多数据失败:', err);
					// 加载失败时，将页码回退
					this.pagination.pageNum[currentTab] = nextPage - 1;
					// 显示错误提示
					uni.showToast({
						title: '加载更多数据失败',
						icon: 'none'
					});
				});
		},
		// 获取设备ID
		getDeviceId() {
			this.deviceId = uni.getStorageSync('deviceId') || '';
			if (this.deviceId) {
				uni.showModal({
					title: '设备信息',
					content: `设备id：${this.deviceId}`,
					showCancel: true,
					cancelText: '取消',
					confirmText: '复制设备ID',
					success: (res) => {
						if (res.confirm) {
							uni.setClipboardData({
								data: this.deviceId,
								success: function () {
									uni.showToast({
										title: '设备ID已复制',
										icon: 'success'
									});
								}
							});
						}
					}
				});
			} else {
				uni.showToast({
					title: '获取设备ID失败',
					icon: 'none'
				});
			}
		},
		// //检查更新
		// checkUpdate() {
		// 	uni.showLoading({ title: '检查中...' });
		// 	const updater = new HotUpdateManager();
		// 	updater.checkUpdate().finally(() => {
		// 		uni.hideLoading();
		// 	});
		// },
		// // 检查更新
		// checkUpdate() {
		// 	// 检查是否为5+App环境
		// 	if (typeof plus !== 'undefined') {
		// 		// 模拟从服务器获取最新版本信息
		// 		// 实际项目中应该从服务器API获取
		// 		const latestVersion = '14.88';
		// 		const currentVersion = plus.runtime.version;
		// 		console.log('当前版本:', currentVersion);
		// 		console.log('最新版本:', latestVersion);

		// 		// 比较版本号
		// 		if (this.compareVersion(latestVersion, currentVersion) > 0) {
		// 			// 有新版本
		// 			this.showUpdateDialog();
		// 		} else {
		// 			// 已是最新版本
		// 			uni.showToast({
		// 				title: '当前已是最新版本',
		// 				icon: 'success'
		// 			});
		// 		}
		// 	} else {
		// 		// 非5+App环境
		// 		uni.showToast({
		// 			title: '更新功能仅在App环境可用',
		// 			icon: 'none'
		// 		});
		// 	}
		// },
		// 显示更新提示框
		// showUpdateDialog() {
		// 	uni.showModal({
		// 		title: '发现新版本',
		// 		content: '有新版本可用，是否更新？',
		// 		confirmText: '立即更新',
		// 		cancelText: '稍后',
		// 		success: (res) => {
		// 			if (res.confirm) {
		// 				this.downloadUpdate();
		// 				this.hasUpdateReminder = false;
		// 			} else if (res.cancel) {
		// 				// 点击稍后，显示未读消息提醒
		// 				this.hasUpdateReminder = true;
		// 			}
		// 		}
		// 	});
		// },
		// 下载更新
		// downloadUpdate() {
		// 	// 检查是否为5+App环境
		// 	if (typeof plus !== 'undefined') {
		// 		// 模拟下载地址
		// 		// 实际项目中应该从服务器API获取
		// 		const apkUrl = 'https://example.com/umettings-latest.apk';

		// 		// 显示下载进度
		// 		uni.showLoading({
		// 			title: '正在下载更新...',
		// 			mask: true
		// 		});

		// 		// 创建下载任务
		// 		const downloadTask = plus.downloader.createDownload(apkUrl, {
		// 			filename: '_doc/update/' // 下载到应用的doc目录下的update文件夹
		// 		}, (download, status) => {
		// 			if (status === 200) {
		// 				// 下载成功
		// 				uni.hideLoading();
		// 				uni.showModal({
		// 					title: '下载完成',
		// 					content: '是否安装更新？',
		// 					confirmText: '安装',
		// 					cancelText: '取消',
		// 					success: (res) => {
		// 						if (res.confirm) {
		// 							// 安装应用
		// 							plus.runtime.install(download.filename, {
		// 								force: false
		// 							}, (installResult) => {
		// 								console.log('安装成功:', installResult);
		// 								// 安装成功后重启应用
		// 								plus.runtime.restart();
		// 							}, (error) => {
		// 								console.log('安装失败:', error);
		// 								uni.showToast({
		// 									title: '安装失败',
		// 									icon: 'none'
		// 								});
		// 							});
		// 						}
		// 					}
		// 				});
		// 			} else {
		// 				// 下载失败
		// 				uni.hideLoading();
		// 				uni.showToast({
		// 					title: '下载失败',
		// 					icon: 'none'
		// 				});
		// 			}
		// 		});

		// 		// 开始下载
		// 		downloadTask.start();

		// 		// 监听下载进度
		// 		downloadTask.addEventListener('statechanged', (task, status) => {
		// 			if (task.state === 3) { // 下载中
		// 				const progress = Math.round((task.downloadedSize / task.totalSize) * 100);
		// 				console.log('下载进度:', progress + '%');
		// 			}
		// 		});
		// 	}
		// },
		// 比较版本号
		// compareVersion(version1, version2) {
		// 	const arr1 = version1.split('.');
		// 	const arr2 = version2.split('.');
		// 	const length1 = arr1.length;
		// 	const length2 = arr2.length;
		// 	const minlength = Math.min(length1, length2);
		// 	let i = 0;
		// 	for (; i < minlength; i++) {
		// 		const a = parseInt(arr1[i]);
		// 		const b = parseInt(arr2[i]);
		// 		if (a > b) {
		// 			return 1;
		// 		} else if (a < b) {
		// 			return -1;
		// 		}
		// 	}
		// 	if (length1 > length2) {
		// 		for (let j = i; j < length1; j++) {
		// 			if (parseInt(arr1[j]) != 0) {
		// 				return 1;
		// 			}
		// 		}
		// 		return 0;
		// 	} else if (length1 < length2) {
		// 		for (let j = i; j < length2; j++) {
		// 			if (parseInt(arr2[j]) != 0) {
		// 				return -1;
		// 			}
		// 		}
		// 		return 0;
		// 	}
		// 	return 0;
		// },
		// 测试获取版本信息
		// testAppVersion() {
		// 	uni.getAppVersion().then(info => {
		// 		console.log('版本名称:', info.version);
		// 		console.log('版本号:', info.versionCode);
		// 		uni.showModal({
		// 			title: '版本信息',
		// 			content: `版本名称: ${info.version}\n版本号: ${info.versionCode}`,
		// 			confirmText: '确定'
		// 		});
		// 	});
		// }
	}
}
</script>

<style>
.container {
	width: 100%;
	min-height: 100vh;
	background: url('/static/background.png') no-repeat center center;
	background-size: cover;
	padding: 40rpx;
	box-sizing: border-box;
	position: relative;
}

/* 背景装饰 */
.container::before {
	content: '';
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-image:
		radial-gradient(circle at 10% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 20%),
		radial-gradient(circle at 90% 30%, rgba(255, 255, 255, 0.1) 0%, transparent 25%),
		radial-gradient(circle at 50% 70%, rgba(255, 255, 255, 0.1) 0%, transparent 20%),
		linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0) 100%);
	animation: wave 20s ease-in-out infinite;
}

@keyframes wave {

	0%,
	100% {
		background-position: 0% 50%;
	}

	50% {
		background-position: 100% 50%;
	}
}

/* 波浪纹理 */
.container::after {
	content: '';
	position: absolute;
	bottom: 0;
	left: 0;
	width: 100%;
	height: 200rpx;
	background-image:
		repeating-linear-gradient(-45deg,
			rgba(255, 255, 255, 0.05),
			rgba(255, 255, 255, 0.05) 10rpx,
			rgba(255, 255, 255, 0) 10rpx,
			rgba(255, 255, 255, 0) 20rpx);
	animation: flow 15s linear infinite;
}

@keyframes flow {
	0% {
		background-position: 0 0;
	}

	100% {
		background-position: 40rpx 40rpx;
	}
}

/* 顶部导航栏 */
.top-nav {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 40rpx;
	padding-bottom: 24rpx;
	border-bottom: 2rpx solid rgba(255, 255, 255, 0.2);
	position: relative;
	z-index: 10;
}

.nav-title {
	font-size: 36rpx;
	font-weight: 700;
	color: #fff;
	text-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.3);
	position: relative;
}

.nav-title::before {
	content: '';
	position: absolute;
	bottom: -8rpx;
	left: 0;
	width: 80rpx;
	height: 4rpx;
	background: linear-gradient(90deg, #4cc9f0 0%, #4361ee 100%);
	border-radius: 2rpx;
}

.nav-actions {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.update-reminder {
	display: flex;
	align-items: center;
	gap: 8rpx;
	padding: 12rpx 20rpx;
	background: #fef3f2;
	border: 2rpx solid #ff4d4f;
	border-radius: 8rpx;
	cursor: pointer;
	transition: all 0.3s ease;
}

.update-reminder:hover {
	background: #fff2f0;
	transform: translateY(-2rpx);
	box-shadow: 0 4rpx 12rpx rgba(255, 77, 79, 0.2);
}

.reminder-dot {
	width: 12rpx;
	height: 12rpx;
	background: #ff4d4f;
	border-radius: 50%;
	animation: pulse 2s infinite;
}

.reminder-text {
	font-size: 24rpx;
	color: #ff4d4f;
	font-weight: 500;
}

@keyframes pulse {
	0% {
		transform: scale(1);
		opacity: 1;
	}

	50% {
		transform: scale(1.2);
		opacity: 0.7;
	}

	100% {
		transform: scale(1);
		opacity: 1;
	}
}

.tab-container {
	display: flex;
	background: #fff;
	border-radius: 8rpx;
	padding: 0;
	margin-bottom: 32rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
	border: 1rpx solid rgba(255, 255, 255, 0.5);
	position: relative;
	z-index: 5;
	overflow: hidden;
}

.tab-item {
	flex: 1;
	text-align: center;
	padding: 20rpx 0;
	color: #4361ee;
	font-size: 26rpx;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.3s ease;
	position: relative;
}

.tab-item:not(:last-child)::after {
	content: '';
	position: absolute;
	right: 0;
	top: 20%;
	bottom: 20%;
	width: 1rpx;
	background: #e8e8e8;
}

.tab-item:hover {
	background: rgba(67, 97, 238, 0.05);
}

.tab-item.active {
	background: #3b82f6;
	color: #fff;
	font-weight: 600;
}

.tab-item.active:hover {
	background: #2563eb;
}



.meeting-list {
	background: rgba(255, 255, 255, 0.9);
	border-radius: 16rpx;
	padding: 32rpx;
	min-height: 600rpx;
	backdrop-filter: blur(20px);
	box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.1);
	position: relative;
	z-index: 5;
	border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.scroll-view {
	height: 800rpx;
	overflow-y: auto;
	padding-right: 10rpx;
}

.scroll-view::-webkit-scrollbar {
	width: 6rpx;
}

.scroll-view::-webkit-scrollbar-track {
	background: #f1f1f1;
	border-radius: 3rpx;
}

.scroll-view::-webkit-scrollbar-thumb {
	background: #3b82f6;
	border-radius: 3rpx;
}

.scroll-view::-webkit-scrollbar-thumb:hover {
	background: #2563eb;
}

.no-meeting {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 120rpx 0;
	background: #f9f9f9;
	border-radius: 12rpx;
	margin: 20rpx 0;
}

.no-meeting-icon {
	font-size: 120rpx;
	margin-bottom: 32rpx;
	color: #d9d9d9;
}

.no-meeting-text {
	font-size: 28rpx;
	color: #666;
	font-weight: 500;
	text-align: center;
}

.meeting-item {
	padding: 36rpx;
	position: relative;
	transition: all 0.3s ease;
	border-radius: 12rpx;
	margin-bottom: 16rpx;
	background: #fff;
	box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.08);
	border: 1rpx solid #e8e8e8;
	overflow: hidden;
	display: flex;
	flex-direction: row;
	align-items: flex-start;
}

/* 横屏模式适配 */
@media (orientation: landscape) {
	.meeting-item {
		flex-direction: row;
		align-items: flex-start;
	}

	.meeting-status-badge {
		margin-bottom: 0;
		margin-right: 16rpx;
		font-size: 34rpx;
	}

	.meeting-content {
		flex: 1;
		margin-bottom: 0;
		margin-right: 16rpx;
	}

	.meeting-action {
		align-self: flex-start;
		margin-top: 4rpx;
	}

	.scroll-view {
		height: 600rpx;
	}

	/* 横屏模式下的字体大小调整 */
	.nav-title {
		font-size: 44rpx;
	}

	.tab-item {
		font-size: 28rpx;
		padding: 20rpx 0;
	}

	.meeting-title {
		font-size: 34rpx;
	}

	.meeting-time {
		font-size: 28rpx;
	}

	.action-button {
		font-size: 32rpx;
		padding: 18rpx 36rpx;
	}

	.no-meeting-text {
		font-size: 34rpx;
	}
}

.meeting-item:hover {
	box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.12);
	border-color: #d9d9d9;
}

.meeting-item:last-child {
	margin-bottom: 0;
}

.meeting-status-badge {
	align-self: flex-start;
	padding: 6rpx 16rpx;
	border-radius: 4rpx;
	font-size: 20rpx;
	font-weight: 600;
	margin-right: 16rpx;
	white-space: nowrap;
}

.meeting-status-badge.pending {
	background: #f6ffed;
	color: #52c41a;
}

.meeting-status-badge.ongoing {
	background: #fff2e8;
	color: #fa8c16;
}

.meeting-status-badge.ended {
	background: #fff1f0;
	color: #ff4d4f;
}

.meeting-content {
	flex: 1;
}

.meeting-title {
	font-size: 28rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 8rpx;
	line-height: 1.4;
}

.meeting-time {
	font-size: 24rpx;
	color: #666;
	display: flex;
	align-items: center;
	margin-bottom: 4rpx;
}

.meeting-info {
	font-size: 22rpx;
	color: #999;
	display: flex;
	align-items: center;
}

.info-text {
	font-size: 22rpx;
	color: #999;
}

/* 横屏模式下的会议内容调整 */
@media (orientation: landscape) {
	.meeting-content {
		margin-bottom: 0;
	}

	.meeting-title {
		font-size: 30rpx;
		margin-bottom: 8rpx;
	}

	.meeting-time {
		font-size: 24rpx;
	}

	.meeting-info {
		font-size: 22rpx;
	}

	.info-text {
		font-size: 22rpx;
	}
}

.time-icon {
	margin-right: 8rpx;
	font-size: 20rpx;
}

.meeting-action {
	align-self: flex-start;
	margin-top: 4rpx;
}

.action-button {
	padding: 16rpx 32rpx;
	background: #3b82f6;
	color: #fff;
	border-radius: 8rpx;
	font-size: 28rpx;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.3s ease;
	white-space: nowrap;
}

/* 横屏模式下的操作按钮调整 */
@media (orientation: landscape) {
	.meeting-action {
		align-self: flex-start;
		margin-top: 4rpx;
	}

	.action-button {
		padding: 14rpx 28rpx;
		font-size: 26rpx;
	}
}

.action-button:hover {
	background: #2563eb;
	transform: translateY(-2rpx);
	box-shadow: 0 4rpx 12rpx rgba(59, 130, 246, 0.3);
}

.action-button:active {
	transform: translateY(0);
	box-shadow: 0 2rpx 8rpx rgba(59, 130, 246, 0.2);
}

/* 加载更多指示器 */
.loading-more {
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	padding: 32rpx 0;
	color: #666;
	font-size: 24rpx;
}

/* 加载图标 */
.loading-spinner {
	width: 40rpx;
	height: 40rpx;
	border: 4rpx solid #f3f3f3;
	border-top: 4rpx solid #3b82f6;
	border-radius: 50%;
	animation: spin 1s linear infinite;
	margin-bottom: 16rpx;
}

/* 旋转动画 */
@keyframes spin {
	0% {
		transform: rotate(0deg);
	}

	100% {
		transform: rotate(360deg);
	}
}

/* 没有更多数据 */
.no-more {
	display: flex;
	justify-content: center;
	align-items: center;
	padding: 32rpx 0;
	color: #999;
	font-size: 24rpx;
}

/* 竖屏模式适配 */
@media (orientation: portrait) {

	/* 调整会议列表容器高度 */
	.scroll-view {
		height: calc(100vh - 200rpx);
		max-height: 900rpx;
	}

	/* 调整会议项布局 */
	.meeting-item {
		flex-direction: column;
		align-items: flex-start;
		padding: 20rpx;
	}

	.meeting-status-badge {
		margin-bottom: 12rpx;
		margin-right: 0;
	}

	.meeting-content {
		margin-bottom: 16rpx;
		margin-right: 0;
		width: 100%;
	}

	.meeting-action {
		align-self: flex-end;
		margin-top: 0;
		width: 100%;
		display: flex;
		justify-content: flex-end;
	}

	.action-button {
		width: 160rpx;
		text-align: center;
	}

	/* 调整容器内边距 */
	.container {
		padding: 20rpx;
	}

	/* 调整顶部导航栏 */
	.top-nav {
		margin-bottom: 20rpx;
		padding-bottom: 16rpx;
	}

	.nav-title {
		font-size: 32rpx;
	}

	/* 调整标签容器 */
	.tab-container {
		margin-bottom: 20rpx;
	}

	.tab-item {
		padding: 16rpx 0;
		font-size: 24rpx;
	}

	/* 调整会议列表 */
	.meeting-list {
		padding: 20rpx;
	}

	/* 调整会议标题 */
	.meeting-title {
		font-size: 26rpx;
	}

	/* 调整会议时间 */
	.meeting-time {
		font-size: 22rpx;
	}
}
</style>