<template>
	<view class="container">
		<view class="header" style="margin-bottom: 3rpx;">
			<view class="back-button" @click="goBack">
				<text class="back-icon">←</text>
			</view>
			<view class="header-title">{{ meeting.title }}</view>
			<view class="header-info">
				<text class="header-info-item">{{ meeting.time }}</text>
			</view>
		</view>

		<!-- 内容区域 -->
		<view class="content-area">
			<!-- 左侧议程 -->
			<view class="agenda-sidebar" :class="{ collapsed: sidebarCollapsed }">
				<!-- 侧边栏控制按钮 -->
				<view class="sidebar-toggle" @click="toggleSidebar">
					<image class="toggle-icon"
						:src="sidebarCollapsed ? '../../static/show.png' : '../../static/hide.png'" mode="aspectFit">
					</image>
				</view>

				<!-- 会议议程安排选项 -->
				<view v-if="meeting.meetingAgendaFile" class="agenda-item"
					:class="{ active: currentPDFIndex === -1 && currentSubIndex === -1 }">
					<view class="agenda-item-header" @click="previewPDF(-1, -1)">
						<text class="agenda-item-title">会议议程安排</text>
					</view>
				</view>
				<view class="agenda-list">
					<view v-for="(mainItem, mainIndex) in meeting.mainAgendaList" :key="mainItem.id" class="agenda-item"
						:class="{ active: expandedAgendaIndex === mainIndex }">
						<view class="agenda-item-header" @click="toggleAgenda(mainIndex)">
							<text class="agenda-item-title">议题{{ mainIndex + 1 }}</text>
							<text class="agenda-item-arrow"
								:class="{ rotated: expandedAgendaIndex === mainIndex }">△</text>
						</view>
						<view class="agenda-item-content" :class="{ expanded: expandedAgendaIndex === mainIndex }">


							<!-- 子议题列表 -->
							<view v-if="mainItem.childrenAgendaList && mainItem.childrenAgendaList.length > 0"
								class="sub-agenda-list">
								<view v-for="(subItem, subIndex) in mainItem.childrenAgendaList" :key="subItem.id"
									class="sub-agenda-item"
									:class="{ active: currentPDFIndex === mainIndex && currentSubIndex === subIndex }">
									<view class="sub-agenda-item-header" @click="previewPDF(mainIndex, subIndex)">
										<text class="sub-agenda-item-title">({{ toChineseNumber(subIndex + 1) }}) {{
											subItem.agendaName }}</text>
									</view>
								</view>
							</view>
							<!-- 无子议题提示 -->
							<view v-else class="no-sub-agenda">
								<text class="no-sub-agenda-text">无子议题</text>
							</view>
						</view>
					</view>
				</view>


			</view>

			<!-- 右侧内容区域 -->
			<view class="main-content" :class="{ expanded: sidebarCollapsed }">
				<!-- PDF预览区域 -->
				<view v-if="!currentPDF" class="content-placeholder">
					<text class="placeholder-icon">📄</text>
					<text class="placeholder-text">请点击左侧议题查看PDF内容</text>
				</view>
				<view v-else class="pdf-preview">
					<view v-if="pdfLoading" class="pdf-loading">
						<view class="loading-spinner"></view>
						<text class="loading-text">加载PDF中...</text>
						<text class="loading-subtext">正在处理PDF文档，请稍候...</text>
					</view>
					<view v-else-if="pdfError" class="pdf-error">
						<text class="error-icon">❌</text>
						<text class="error-text">加载失败</text>
						<text class="error-subtext">无法加载PDF文档，请重试</text>
						<view class="error-button" @click="retryLoading">重新加载</view>
					</view>
					<view v-else-if="!pdfUrl" class="pdf-error">
						<text class="error-icon">📄</text>
						<text class="error-text">无PDF文件</text>
						<text class="error-subtext">当前议题没有关联的PDF文件</text>
					</view>
					<view v-else class="pdf-content">
						<view class="pdf-header">
							<text class="pdf-title">
								<template v-if="currentPDFIndex === -1 && currentSubIndex === -1">
									会议议程安排
								</template>
								<template v-else-if="currentSubIndex === -1">
									议题{{ currentPDFIndex + 1 }}: {{ meeting.mainAgendaList[currentPDFIndex].agendaName
									}}
								</template>
								<template v-else>
									议题{{ currentPDFIndex + 1 }}-子议题{{ currentSubIndex + 1 }}: {{
										meeting.mainAgendaList[currentPDFIndex].childrenAgendaList[currentSubIndex].agendaName
									}}
								</template>
							</text>
						</view>
						<view class="pdf-body">
							<!-- #ifdef H5 -->
							<canvas id="pdfCanvas" style="width: 100%; height: 100%;"></canvas>
							<!-- #endif -->
							<!-- #ifndef H5 -->
							<iframe :src="iframeSrc" style="width: 100%; height: 100%; border: none;"></iframe>
							<!-- #endif -->
						</view>
					</view>
				</view>
			</view>
		</view>


	</view>
</template>

<script>
import request from '../../utils/request';
export default {
	data() {
		return {
			meeting: {
				title: '',
				time: '',
				location: '',
				type: '',
				mainAgendaList: [],
				materials: [],
				status: 'pending' // pending: 待召开, ongoing: 进行中, ended: 已结束
			},
			currentPDF: null,
			currentPDFIndex: -1,
			currentSubIndex: -1,
			expandedAgendaIndex: -1,
			sidebarCollapsed: false,
			pdfLoading: false,
			pdfError: false,
			// PDF URL
			pdfUrl: '',
			iframeSrc: '',
			//请求地址
			baseUrl: 'http://115.190.255.36:9090/paperless/file/',
			// baseUrl: 'http://192.168.1.252:19098/paperless/file/',
			// 设备ID
			deviceId: '',
		};
	},
	onLoad(options) {

		// console.log('收到的参数:', options);
		// 获取设备ID
		this.deviceId = uni.getStorageSync('deviceId') || '';
		// 从路由参数中获取会议信息
		if (options.id) {
			// 根据ID从API获取会议详情
			console.log('调用 loadMeetingDetail 方法，ID:', options.id);
			this.loadMeetingDetail(options.id);
		} else if (options.title) {
			// 使用传递的参数构建会议对象
			console.log('使用传递的参数构建会议对象');
			this.meeting = {
				id: options.id ? decodeURIComponent(options.id) : '',
				title: decodeURIComponent(options.title),
				time: options.meetingStartTime ? decodeURIComponent(options.meetingStartTime) + ' - ' + decodeURIComponent(options.meetingEndTime) : decodeURIComponent(options.time),
				location: options.location ? decodeURIComponent(options.location) : '',
				type: options.meetingType ? decodeURIComponent(options.meetingType) : decodeURIComponent(options.type),
				status: options.meetingStatus ? this.getStatusById(decodeURIComponent(options.meetingStatus)) : this.getStatusByTime(decodeURIComponent(options.time)),
				mainAgendaList: options.mainAgendaList ? JSON.parse(decodeURIComponent(options.mainAgendaList)) : (options.agenda ? JSON.parse(decodeURIComponent(options.agenda)) : ['1. 讨论议题一', '2. 讨论议题二', '3. 其他事项']),
				materials: options.materials ? JSON.parse(decodeURIComponent(options.materials)) : [{ name: '会议材料1.pdf', size: '2.5MB' }, { name: '会议材料2.docx', size: '1.8MB' }],
				meetingAgendaFile: options.meetingAgendaFile ? JSON.parse(decodeURIComponent(options.meetingAgendaFile)) : { fileName: 'meeting_agenda.pdf', originFileName: '会议议程安排.pdf', size: 1024000 }
			};

		} else {
			// 模拟数据，实际项目中应从API获取
			console.log('使用模拟数据');
			this.loadMeetingDetail();
		}
	},


	methods: {
		// 将数字转换为中文数字
		toChineseNumber(num) {
			const chineseNumbers = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
			return chineseNumbers[num - 1] || num;
		},
		// Base64编码
		base64Encode(str) {
			if (typeof btoa !== 'undefined') {
				// 使用现代浏览器支持的方法，避免使用已废弃的unescape
				return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => {
					return String.fromCharCode(parseInt(p1, 16));
				}));
			} else if (typeof Buffer !== 'undefined') {
				return Buffer.from(str).toString('base64');
			} else {
				console.error('Base64 encoding not supported');
				return str;
			}
		},
		goBack() {
			uni.navigateBack();
		},
		getStatusText(status) {
			const statusMap = {
				pending: '待召开',
				ongoing: '进行中',
				ended: '已结束'
			};
			return statusMap[status] || '未知状态';
		},
		// 根据会议状态ID获取会议状态
		getStatusById(statusId) {
			const statusMap = {
				'0': 'pending',
				'1': 'ongoing',
				'2': 'ended'
			};
			return statusMap[statusId] || 'pending';
		},
		// 根据当前时间计算会议状态
		getStatusByTime(meetingTime) {
			const now = new Date();
			const meetingDate = new Date(meetingTime);
			const timeDiff = meetingDate - now;
			const hoursDiff = timeDiff / (1000 * 60 * 60);

			if (hoursDiff > 0) {
				return 'pending';
			} else if (hoursDiff > -2) {
				return 'ongoing';
			} else {
				return 'ended';
			}
		},
		loadMeetingDetail(id) {
			console.log('进入 loadMeetingDetail 方法，ID:', id);
			// 显示加载提示
			uni.showLoading({
				title: '加载中...'
			});

			// const deviceId = 'ded9cb13bea44569957c7911ed179ffe';

			// 如果有id参数，从API获取会议详情
			if (id) {
				console.log('准备发送API请求，ID:', id);
				request(`/portal/meetingInfo/${id}`, {
					header: {
						'Device-Id': this.deviceId
					}
				})
					.then(res => {
						console.log('API请求成功，返回数据:', res);
						// 处理返回的数据
						if (res && res.data) {
							const data = res.data;
							this.meeting = {
								id: data.id,
								title: data.name,
								time: data.meetingStartTime ? data.meetingStartTime + ' - ' + data.meetingEndTime : '',
								location: data.location || '',
								type: data.meetingType === 1 ? '党组、主席会议' : data.meetingType === 2 ? '工作例会' : '其他会议',
								status: this.getStatusById(data.meetingStatus),
								mainAgendaList: data.mainAgendaList || [],
								meetingAgendaFile: data.meetingAgendaFile || null,
								materials: data.meetingAgendaFile ? [{ name: data.meetingAgendaFile.originFileName, size: this.formatFileSize(data.meetingAgendaFile.size) }] : []
							};
							// 自动预览会议议程安排
							this.previewPDF(-1, -1);
						} else {
							// 显示错误提示
							console.log('API返回数据格式错误:', res);
							uni.showToast({
								title: '获取会议详情失败',
								icon: 'none'
							});
						}
					})
					.catch(err => {
						console.error('获取会议详情失败:', err);
						// 显示错误提示
						uni.showToast({
							title: '获取会议详情失败',
							icon: 'none'
						});
					})
					.finally(() => {
						// 隐藏加载提示
						uni.hideLoading();
					});
			} else {
				// 模拟数据，实际项目中应从API获取
				console.log('使用模拟数据');
				this.meeting = {
					title: '测试会议',
					time: '2026-02-15 09:00',
					location: '一号会议室',
					type: '党组、主席会议',
					status: 'ended',
					mainAgendaList: [
						{
							id: '1',
							agendaName: '议题一',
							sortOrder: '1',
							level: '1',
							childrenAgendaList: [
								{
									id: '1-1',
									agendaName: '第一会议',
									sortOrder: '1',
									level: '2'
								},
								{
									id: '1-2',
									agendaName: '测试会议一',
									sortOrder: '2',
									level: '2'
								},
								{
									id: '1-3',
									agendaName: '测试会议二',
									sortOrder: '3',
									level: '2'
								}
							]
						}
					],
					materials: [
						{ name: '年度工作计划草案.pdf', size: '2.5MB' },
						{ name: '人事任免议案.docx', size: '1.8MB' }
					],
					meetingAgendaFile: {
						fileName: 'meeting_agenda.pdf',
						originFileName: '会议议程安排.pdf',
						size: 1024000
					}
				};
				// 隐藏加载提示
				uni.hideLoading();
				// 自动预览会议议程安排
				this.previewPDF(-1, -1);
			}
		},
		// 格式化文件大小
		formatFileSize(size) {
			if (size < 1024) {
				return size + 'B';
			} else if (size < 1024 * 1024) {
				return (size / 1024).toFixed(2) + 'KB';
			} else {
				return (size / (1024 * 1024)).toFixed(2) + 'MB';
			}
		},
		// 切换议题展开/收起状态
		toggleAgenda(mainIndex) {
			if (this.expandedAgendaIndex === mainIndex) {
				this.expandedAgendaIndex = -1;
			} else {
				this.expandedAgendaIndex = mainIndex;
				// 如果当前选中的是会议议程安排，则取消其选中状态
				if (this.currentPDFIndex === -1 && this.currentSubIndex === -1) {
					this.currentPDF = null;
				}
			}
		},
		// 预览议题内容
		previewPDF(mainIndex, subIndex) {
			this.currentPDFIndex = mainIndex;
			this.currentSubIndex = subIndex;
			this.pdfLoading = true;
			this.pdfError = false;
			// 如果点击的是会议议程安排，则取消其他议题的展开状态
			if (mainIndex === -1 && subIndex === -1) {
				this.expandedAgendaIndex = -1;
			}

			let fileName = '';

			// 会议议程安排选项
			if (mainIndex === -1 && subIndex === -1 && this.meeting.meetingAgendaFile) {
				if (this.meeting.meetingAgendaFile.fileName) {
					fileName = this.meeting.meetingAgendaFile.fileName;
					console.log('使用meetingAgendaFile中的fileName:', fileName);
				} else if (this.meeting.meetingAgendaFile.originFileName) {
					fileName = this.meeting.meetingAgendaFile.originFileName;
					console.log('使用meetingAgendaFile中的originFileName:', fileName);
				}
			} else {
				// 后续议题的fileName在agendaFile中获取
				// 获取当前议题
				const mainItem = this.meeting.mainAgendaList[mainIndex];
				let currentItem = mainItem;

				// 如果是子议题，获取子议题
				if (subIndex !== -1 && mainItem.childrenAgendaList) {
					currentItem = mainItem.childrenAgendaList[subIndex];
				}

				// 检查agendaFile中的fileName
				if (currentItem.agendaFile && currentItem.agendaFile.fileName) {
					fileName = currentItem.agendaFile.fileName;
					console.log('使用agendaFile中的fileName:', fileName);
				} else if (currentItem.fileName) {
					fileName = currentItem.fileName;
					console.log('使用currentItem.fileName:', fileName);
				} else if (currentItem.originFileName) {
					fileName = currentItem.originFileName;
					console.log('使用currentItem.originFileName:', fileName);
				} else if (currentItem.file && currentItem.file.fileName) {
					fileName = currentItem.file.fileName;
					console.log('使用currentItem.file.fileName:', fileName);
				} else if (currentItem.file && currentItem.file.originFileName) {
					fileName = currentItem.file.originFileName;
					console.log('使用currentItem.file.originFileName:', fileName);
				}
			}

			console.log('最终获取到的fileName:', fileName);

			if (fileName) {
				// const header = {
				// 	'Device-Id': uni.getStorageSync('deviceId') || 'default-device-id',
				// }

				// request({
				// 	method: 'GET',
				// 	url: `/portal/annotation/get?fileName=${fileName}`,
				// 	header: header,
				// 	success: (res) => {
				// 		console.log('获取文件URL成功:', res);
				// 		const content = res.data.data.content;
				// 		console.log('获取到的content:', content);

				// 		// 等待iframe加载完成后发送消息

				// 		// 获取iframe元素
				// 		const iframe = document.querySelector('iframe');
				// 		if (iframe && content) {
				// 			// 向iframe发送消息，传递content数据
				// 			iframe.contentWindow.postMessage({
				// 				type: 'loadAnnotations',
				// 				annotations: content
				// 			}, '*');
				// 			console.log('已向iframe发送标注数据');
				// 		} else if (iframe) {
				// 			// 如果content为空，发送清除标注的消息
				// 			iframe.contentWindow.postMessage({
				// 				type: 'clearAnnotations'
				// 			}, '*');
				// 			console.log('已向iframe发送清除标注的消息');
				// 		}

				// 	},
				// 	fail: (err) => {
				// 		console.error('请求失败:', err);
				// 	}


				// });
				// 构建完整地址
				const fullUrl = this.baseUrl + fileName;
				console.log('构建的完整地址:', fullUrl);

				// 直接使用完整地址，pdf.js会直接加载
				this.pdfUrl = fullUrl;

				// 构建iframeSrc正确路径
				const pdfjsPath = '/static/pdfjs/web/viewer.html';
				const fileParam = '?file=' + encodeURIComponent(fullUrl);
				const deviceIdParam = '&deviceId=' + uni.getStorageSync('deviceId') + '&fileName=' + fileName;

				// 对于非H5平台，使用正确的本地路径
				if (typeof plus !== 'undefined' && plus.io) {
					// 转换本地pdfjs路径，而不是完整URL
					const localPdfjsPath = plus.io.convertLocalFileSystemURL(pdfjsPath);
					this.iframeSrc = localPdfjsPath + fileParam + deviceIdParam;
				} else {
					// 对于H5平台，直接使用相对路径
					this.iframeSrc = pdfjsPath + fileParam + deviceIdParam;
				}
				console.log('最终pdfUrl:', this.pdfUrl);
				console.log('最终iframeSrc:', this.iframeSrc);
			} else {
				// 如果没有文件，清空pdfUrl
				this.pdfUrl = '';
				this.iframeSrc = '';
				console.log('未找到文件，清空pdfUrl和iframeSrc');
			}

			// 模拟内容加载延迟
			setTimeout(() => {
				this.currentPDF = 'content-loaded'; // 仅作为标记，实际内容通过 currentPDFIndex 和 currentSubIndex 获取
				this.pdfLoading = false;
				// 使用PDF.js加载PDF文件
				this.loadPDFWithPDFJS();
			}, 300);
		},


		// 重新加载
		retryLoading() {
			if (this.currentPDFIndex !== -1) {
				this.previewPDF(this.currentPDFIndex, this.currentSubIndex);
			}
		},

		// 切换侧边栏显示/隐藏
		toggleSidebar() {
			this.sidebarCollapsed = !this.sidebarCollapsed;
		},
		// 使用PDF.js加载PDF文件
		loadPDFWithPDFJS() {
			if (!this.pdfUrl) return;

			// 检查是否在浏览器环境中
			if (typeof document !== 'undefined') {
				const canvas = document.getElementById('pdfCanvas');
				if (!canvas) return;

				const ctx = canvas.getContext('2d');

				// 加载PDF文件
				pdfjsLib.getDocument(this.pdfUrl).promise.then(pdf => {
					console.log('PDF加载成功，页数:', pdf.numPages);

					// 渲染第一页
					pdf.getPage(1).then(page => {
						const viewport = page.getViewport({ scale: 1.5 });

						// 设置canvas尺寸
						canvas.height = viewport.height;
						canvas.width = viewport.width;

						// 渲染PDF页面
						const renderContext = {
							canvasContext: ctx,
							viewport: viewport
						};

						page.render(renderContext).promise.then(() => {
							console.log('PDF渲染成功');
						}).catch(error => {
							console.error('PDF渲染失败:', error);
							this.pdfError = true;
						});
					}).catch(error => {
						console.error('获取PDF页面失败:', error);
						this.pdfError = true;
					});
				}).catch(error => {
					console.error('PDF加载失败:', error);
					this.pdfError = true;
				});
			} else {
				// 在非浏览器环境中，使用默认的PDF预览方式
				console.log('非浏览器环境，使用默认PDF预览');
			}
		},



	}
};
</script>

<style>
/* 全局样式重置 */
* {
	margin: 0;
	padding: 0;
	box-sizing: border-box;
}

.container {
	width: 100%;
	min-height: 100vh;
	background-image: url('../../static/line.png');
	background-size: cover;
	background-position: center;
	background-repeat: no-repeat;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.header {
	display: flex;
	align-items: center;
	height: 80rpx;
	background-image: url('../../static/line.png');
	background-size: cover;
	background-position: center;
	background-repeat: no-repeat;
	color: #fff;
	padding: 0 30rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.15);
	position: relative;
	z-index: 10;
}

.header::after {
	content: '';
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	height: 2rpx;
	background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
}

.back-button {
	width: 60rpx;
	height: 60rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	border-radius: 50%;
	transition: background-color 0.3s ease;
}

.back-button:hover {
	background-color: rgba(255, 255, 255, 0.1);
}

.back-icon {
	font-size: 36rpx;
	font-weight: bold;
	color: #fff;
}

.header-title {
	font-size: 34rpx;
	font-weight: 600;
	margin-left: 20rpx;
	flex: 1;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.header-info {
	display: flex;
	align-items: center;
	gap: 12rpx;
	font-size: 22rpx;
	opacity: 0.9;
}

.header-info-item {
	white-space: nowrap;
}

.header-info-divider {
	color: rgba(255, 255, 255, 0.6);
}

/* 内容区域 */
.content-area {
	display: flex;
	height: calc(100vh - 80rpx);
	background-color: #fff;
}

/* 左侧议程 */
.agenda-sidebar {
	width: 320rpx;
	background-color: #f9fafb;
	border-right: 1rpx solid #e5e7eb;
	display: flex;
	flex-direction: column;
	box-shadow: 2rpx 0 8rpx rgba(0, 0, 0, 0.05);
	transition: width 0.3s ease;
	position: relative;
}

/* 侧边栏控制按钮 */
.sidebar-toggle {
	position: absolute;
	top: 50%;
	right: -20rpx;
	transform: translateY(-50%);
	width: 40rpx;
	height: 80rpx;
	background-color: transparent;
	border-radius: 0 20rpx 20rpx 0;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	box-shadow: none;
	z-index: 10;
	transition: all 0.3s ease;
}

.sidebar-toggle:hover {
	background-color: transparent;
	transform: translateY(-50%) scale(1.05);
}

.toggle-icon {
	width: 36rpx;
	height: 36rpx;
	transition: transform 0.3s ease;
}

/* 侧边栏折叠状态 */
.agenda-sidebar.collapsed {
	width: 40rpx;
	overflow: hidden;
}

.agenda-sidebar.collapsed .sidebar-toggle {
	right: 0;
}

.agenda-sidebar.collapsed .sidebar-toggle .toggle-icon {
	transform: rotate(0deg);
}

/* 确保折叠时按钮可见 */
.agenda-sidebar.collapsed .sidebar-toggle {
	position: absolute;
	top: 50%;
	left: 0;
	transform: translateY(-50%);
	width: 40rpx;
	height: 80rpx;
	background-color: transparent;
	border-radius: 0 20rpx 20rpx 0;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	box-shadow: none;
	z-index: 10;
	transition: all 0.3s ease;
}

/* 响应式调整 - 中等屏幕 */
@media screen and (min-width: 751rpx) and (max-width: 1080rpx) {
	.agenda-sidebar {
		width: 280rpx;
	}
}

/* 响应式调整 - 大屏幕 */
@media screen and (min-width: 1081rpx) {
	.agenda-sidebar {
		width: 360rpx;
	}
}

.agenda-list {
	flex: 1;
	overflow-y: auto;
	padding: 16rpx;
}

.agenda-item {
	background-color: #60a5fa;
	color: #fff;
	border-radius: 16rpx;
	margin: 0 16rpx 16rpx 16rpx;
	overflow: hidden;
	transition: all 0.3s ease;
	position: relative;
}



.agenda-item-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 24rpx 24rpx;
	cursor: pointer;
}

.agenda-item-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #fff;
	flex: 1;
	text-align: center;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.agenda-item-arrow {
	font-size: 20rpx;
	color: #fff;
	font-weight: bold;
}

.agenda-item.active .agenda-item-arrow {
	transform: rotate(180deg);
}

.agenda-item.active {
	background-color: #3b82f6;
}

.agenda-item-content {
	padding: 24rpx;
	background-color: #ffffff;
	display: none;
	animation: slideDown 0.3s ease;
	transition: all 0.3s ease;
}

/* 平滑滚动 */
* {
	scroll-behavior: smooth;
}

/* 滚动条样式优化 */
::-webkit-scrollbar {
	width: 6rpx;
	height: 6rpx;
}

::-webkit-scrollbar-track {
	background: #f1f1f1;
	border-radius: 3rpx;
}

::-webkit-scrollbar-thumb {
	background: #c1c1c1;
	border-radius: 3rpx;
	transition: background 0.3s ease;
}

::-webkit-scrollbar-thumb:hover {
	background: #a1a1a1;
}

.agenda-list::-webkit-scrollbar-thumb:hover {
	background: #3b82f6;
}

.agenda-item-content.expanded {
	display: block;
}

.agenda-item-text {
	font-size: 24rpx;
	color: #444;
	line-height: 1.6;
	font-weight: 500;
	white-space: pre-wrap;
}

.agenda-item.active .agenda-item-text {
	color: #333;
}

/* 子议题列表 */
.sub-agenda-list {
	margin-top: 20rpx;
	padding-left: 24rpx;
}

/* 子议题项 */
.sub-agenda-item {
	background-color: #ffffff;
	border-radius: 8rpx;
	margin: 0 0 16rpx 0;
	overflow: hidden;
	position: relative;
	border: 2rpx solid transparent;
	transition: all 0.3s ease;
}

/* 子议题头部 */
.sub-agenda-item-header {
	padding: 18rpx 24rpx;
	cursor: pointer;
	transition: all 0.3s ease;
}

/* 子议题标题 */
.sub-agenda-item-title {
	font-size: 24rpx;
	font-weight: 600;
	color: #3b82f6;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	transition: all 0.3s ease;
}

/* 子议题选中样式 */
.sub-agenda-item.active {
	background-color: #eff6ff;
	border-color: #3b82f6;
	box-shadow: 0 2rpx 8rpx rgba(59, 130, 246, 0.15);
}

.sub-agenda-item.active .sub-agenda-item-header {
	background-color: rgba(59, 130, 246, 0.1);
}

.sub-agenda-item.active .sub-agenda-item-title {
	color: #1e40af;
	font-weight: 700;
}

/* 无子议题提示 */
.no-sub-agenda {
	padding: 30rpx 24rpx;
	text-align: center;
}

.no-sub-agenda-text {
	font-size: 24rpx;
	color: #999;
	font-weight: 500;
}

/* 子议题内容 */
.sub-agenda-item-content {
	padding: 16rpx 20rpx;
	display: none;
	animation: slideDown 0.3s ease;
}

.sub-agenda-item-content.expanded {
	display: block;
}

/* 选中状态下的子议题内容 */
.sub-agenda-item.active .sub-agenda-item-content {
	background-color: #eff6ff;
}

/* 子议题文本 */
.sub-agenda-item-text {
	font-size: 20rpx;
	color: #555;
	line-height: 1.5;
	font-weight: 500;
	white-space: pre-wrap;
	margin-bottom: 12rpx;
}

/* 议题文件信息 */
.agenda-file-info {
	margin-top: 12rpx;
	padding: 12rpx 16rpx;
	background-color: #f0f9ff;
	border: 1rpx solid #dbeafe;
	border-radius: 6rpx;
	display: flex;
	align-items: center;
	gap: 8rpx;
}

.file-label {
	font-size: 20rpx;
	color: #3b82f6;
	font-weight: 500;
}

.file-name {
	font-size: 20rpx;
	color: #444;
	font-weight: 500;
	flex: 1;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

@keyframes slideDown {
	from {
		opacity: 0;
		transform: translateY(-10rpx);
	}

	to {
		opacity: 1;
		transform: translateY(0);
	}
}

/* 会议材料 */
.materials-section {
	margin-top: 20rpx;
	padding: 0 16rpx 20rpx;
}

.materials-header {
	background-color: #f3f4f6;
	color: #333;
	padding: 16rpx 20rpx;
	font-size: 24rpx;
	font-weight: 600;
	border-radius: 8rpx 8rpx 0 0;
	border: 1rpx solid #e5e7eb;
	border-bottom: none;
}

.materials-header-text {
	color: #333;
	font-size: 24rpx;
	font-weight: 600;
}

.materials-list {
	background-color: #fff;
	border: 1rpx solid #e5e7eb;
	border-radius: 0 0 8rpx 8rpx;
	overflow: hidden;
}

.material-item {
	display: flex;
	align-items: center;
	padding: 20rpx;
	border-bottom: 1rpx solid #f3f4f6;
	transition: background-color 0.3s ease;
}

.material-item:hover {
	background-color: #f9fafb;
}

.material-item:last-child {
	border-bottom: none;
}

.material-icon {
	font-size: 32rpx;
	margin-right: 16rpx;
}

.material-info {
	flex: 1;
}

.material-name {
	font-size: 24rpx;
	color: #333;
	font-weight: 500;
	margin-bottom: 4rpx;
	display: block;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.material-size {
	font-size: 20rpx;
	color: #666;
}

.material-download {
	background-color: #3b82f6;
	color: #fff;
	padding: 8rpx 16rpx;
	border-radius: 16rpx;
	font-size: 20rpx;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.3s ease;
}

.material-download:hover {
	background-color: #2563eb;
	transform: scale(1.05);
}

/* 右侧内容区域 */
.main-content {
	flex: 1;
	background-color: #fff;
	position: relative;
	display: flex;
	flex-direction: column;
	min-height: 0;
	box-shadow: -2rpx 0 8rpx rgba(0, 0, 0, 0.05);
	transition: all 0.3s ease;
}

/* 侧边栏折叠时右侧内容区域样式 */
.main-content.expanded {
	margin-left: 0;
	box-shadow: none;
}



/* 内容占位符 */
.content-placeholder {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	color: #999;
	background-color: #f9fafb;
	padding: 60rpx;
	text-align: center;
}

.placeholder-icon {
	font-size: 120rpx;
	margin-bottom: 30rpx;
	opacity: 0.5;
}

.placeholder-text {
	color: #666;
	font-size: 32rpx;
	font-weight: 500;
	margin-bottom: 16rpx;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}



/* PDF预览区域 */
.pdf-preview {
	flex: 1;
	width: 100%;
	position: relative;
	display: flex;
	flex-direction: column;
}

/* PDF加载中 */
.pdf-loading {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	background-color: #f9fafb;
	position: relative;
}

.loading-spinner {
	width: 80rpx;
	height: 80rpx;
	border: 8rpx solid #f3f4f6;
	border-top: 8rpx solid #3b82f6;
	border-radius: 50%;
	animation: spin 1s linear infinite;
	margin-bottom: 30rpx;
	box-shadow: 0 0 20rpx rgba(59, 130, 246, 0.2);
}

@keyframes spin {
	0% {
		transform: rotate(0deg);
	}

	100% {
		transform: rotate(360deg);
	}
}

.loading-text {
	color: #333;
	font-size: 28rpx;
	font-weight: 600;
	margin-bottom: 12rpx;
	text-align: center;
}

.loading-subtext {
	color: #666;
	font-size: 22rpx;
	text-align: center;
	max-width: 80%;
	line-height: 1.5;
}

/* 错误提示条 */
.error-bar {
	background-color: #fef2f2;
	border-bottom: 1rpx solid #fee2e2;
	padding: 16rpx 0;
	position: relative;
	z-index: 10;
}

.error-bar-content {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 30rpx;
	gap: 16rpx;
}

.error-bar-icon {
	font-size: 32rpx;
	flex-shrink: 0;
}

.error-bar-text {
	flex: 1;
	font-size: 24rpx;
	color: #b91c1c;
	font-weight: 500;
}

.error-bar-actions {
	display: flex;
	align-items: center;
	gap: 24rpx;
	flex-shrink: 0;
}

.error-bar-link {
	font-size: 22rpx;
	color: #3b82f6;
	cursor: pointer;
	transition: color 0.3s ease;
	font-weight: 500;
}

.error-bar-link:hover {
	color: #2563eb;
	text-decoration: underline;
}

.error-bar-close {
	font-size: 22rpx;
	color: #666;
	cursor: pointer;
	transition: color 0.3s ease;
	font-weight: 500;
	padding: 6rpx 12rpx;
	border-radius: 8rpx;
	background-color: rgba(0, 0, 0, 0.05);
}

.error-bar-close:hover {
	color: #333;
	background-color: rgba(0, 0, 0, 0.1);
}

/* PDF加载错误 */
.pdf-error {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	background-color: #f9fafb;
	padding: 60rpx;
	text-align: center;
	position: relative;
}

.error-icon {
	font-size: 120rpx;
	margin-bottom: 30rpx;
	color: #ef4444;
}

.error-text {
	color: #ef4444;
	font-size: 36rpx;
	font-weight: 600;
	margin-bottom: 16rpx;
}

.error-subtext {
	color: #666;
	font-size: 24rpx;
	margin-bottom: 30rpx;
	line-height: 1.5;
	max-width: 80%;
}

.error-button {
	background-color: #3b82f6;
	color: #fff;
	padding: 16rpx 36rpx;
	border-radius: 10rpx;
	font-size: 24rpx;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.3s ease;
	box-shadow: 0 4rpx 12rpx rgba(59, 130, 246, 0.2);
	border: none;
}

.error-button:hover {
	background-color: #2563eb;
	transform: translateY(-2rpx);
	box-shadow: 0 6rpx 16rpx rgba(59, 130, 246, 0.3);
}

.error-button:active {
	transform: translateY(0);
	box-shadow: 0 2rpx 8rpx rgba(59, 130, 246, 0.3);
}

/* 议题内容预览区域 */
.agenda-content-preview {
	flex: 1;
	width: 100%;
	position: relative;
	display: flex;
	flex-direction: column;
}

/* 议题内容 */
.agenda-content {
	flex: 1;
	width: 100%;
	overflow: auto;
	padding: 40rpx;
	background-color: #f9fafb;
}

.agenda-content-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	background-color: #3b82f6;
	color: #fff;
	padding: 24rpx 30rpx;
	border-radius: 12rpx 12rpx 0 0;
	margin-bottom: 1rpx;
}

.agenda-content-title {
	font-size: 32rpx;
	font-weight: 600;
}

.agenda-content-status {
	padding: 6rpx 16rpx;
	border-radius: 16rpx;
	font-size: 20rpx;
	font-weight: 500;
}

.agenda-content-status.pending {
	background-color: rgba(255, 255, 255, 0.2);
	color: #fff;
}

.agenda-content-status.ongoing {
	background-color: #f59e0b;
	color: #fff;
}

.agenda-content-status.ended {
	background-color: #10b981;
	color: #fff;
}

.agenda-content-body {
	background-color: #fff;
	padding: 50rpx;
	border-radius: 0 0 12rpx 12rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.agenda-content-text {
	font-size: 30rpx;
	line-height: 1.8;
	color: #333;
	white-space: pre-wrap;
	margin-bottom: 40rpx;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.agenda-content-footer {
	margin-top: 30rpx;
	padding: 24rpx 30rpx;
	background-color: #f3f4f6;
	border-radius: 12rpx;
}



.agenda-content-note {
	font-size: 22rpx;
	color: #666;
	text-align: center;
	margin-top: 20rpx;
	padding-top: 20rpx;
	border-top: 1rpx solid #e5e7eb;
}

/* PDF预览区域 */
.pdf-preview {
	flex: 1;
	width: 100%;
	position: relative;
	display: flex;
	flex-direction: column;
	background-color: #f9fafb;
}

/* PDF内容 */
.pdf-content {
	flex: 1;
	width: 100%;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

/* PDF头部 */
.pdf-header {
	background-color: #3b82f6;
	color: #fff;
	padding: 24rpx 30rpx;
	border-radius: 12rpx 12rpx 0 0;
	margin-bottom: 1rpx;
}

/* PDF标题 */
.pdf-title {
	font-size: 32rpx;
	font-weight: 600;
}

/* PDF主体 */
.pdf-body {
	flex: 1;
	background-color: #f5f5f5;
	padding: 40rpx;
	border-radius: 0 0 12rpx 12rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
	overflow: auto;
	display: flex;
	justify-content: center;
	align-items: flex-start;
}

/* PDF页面 */
.pdf-page {
	width: 100%;
	max-width: 800rpx;
	background-color: #fff;
	border: 1rpx solid #e5e7eb;
	border-radius: 8rpx;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
	transition: transform 0.3s ease;
}

/* PDF页面内容 */
.pdf-page-content {
	padding: 60rpx;
	min-height: 800rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	text-align: center;
}

/* PDF页面标题 */
.pdf-page-title {
	font-size: 36rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 40rpx;
}

/* PDF页面文本 */
.pdf-page-text {
	font-size: 30rpx;
	line-height: 1.8;
	color: #555;
	margin-bottom: 60rpx;
}

/* PDF页码 */
.pdf-page-note {
	font-size: 24rpx;
	color: #999;
	margin-top: auto;
	padding-top: 40rpx;
	border-top: 1rpx solid #e5e7eb;
	width: 100%;
	text-align: center;
}

/* 键盘快捷键提示对话框样式 */
.shortcuts-dialog {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 10000;
	backdrop-filter: blur(8rpx);
	animation: fadeIn 0.3s ease;
}

.shortcuts-content {
	background-color: #fff;
	border-radius: 12rpx;
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.2);
	width: 90%;
	max-width: 600rpx;
	max-height: 80vh;
	overflow: hidden;
	animation: slideUp 0.3s ease;
	position: relative;
}

.shortcuts-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 24rpx 30rpx;
	background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
	color: #fff;
	position: relative;
}

.shortcuts-header::after {
	content: '';
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	height: 2rpx;
	background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
}

.shortcuts-title {
	font-size: 28rpx;
	font-weight: 600;
}

.shortcuts-close {
	font-size: 36rpx;
	font-weight: bold;
	cursor: pointer;
	transition: all 0.3s ease;
	padding: 8rpx;
	border-radius: 50%;
}

.shortcuts-close:hover {
	background-color: rgba(255, 255, 255, 0.2);
	transform: rotate(90deg);
}

.shortcuts-list {
	padding: 30rpx;
	max-height: 60vh;
	overflow-y: auto;
}

.shortcuts-item {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #f3f4f6;
	transition: all 0.3s ease;
}

.shortcuts-item:last-child {
	border-bottom: none;
}

.shortcuts-item:hover {
	background-color: #f9fafb;
	padding-left: 16rpx;
	padding-right: 16rpx;
	border-radius: 8rpx;
}

.shortcuts-action {
	font-size: 24rpx;
	color: #333;
	font-weight: 500;
}

.shortcuts-key {
	font-size: 22rpx;
	color: #3b82f6;
	font-weight: 600;
	background-color: #f0f9ff;
	padding: 6rpx 12rpx;
	border-radius: 6rpx;
	border: 1rpx solid #dbeafe;
}

.shortcuts-footer {
	padding: 20rpx 30rpx;
	background-color: #f9fafb;
	border-top: 1rpx solid #e5e7eb;
	text-align: center;
}

.shortcuts-note {
	font-size: 20rpx;
	color: #666;
	line-height: 1.5;
}

/* 动画效果 */
@keyframes fadeIn {
	from {
		opacity: 0;
	}

	to {
		opacity: 1;
	}
}

@keyframes slideUp {
	from {
		opacity: 0;
		transform: translateY(30rpx);
	}

	to {
		opacity: 1;
		transform: translateY(0);
	}
}

/* 响应式设计 - 保持与横屏一致的布局 */
@media screen and (max-width: 750rpx) {
	.header {
		padding: 0 20rpx;
		height: 72rpx;
		flex-wrap: nowrap;
		gap: 10rpx;
	}

	.header-title {
		font-size: 24rpx;
		margin-left: 15rpx;
		flex: 1;
	}

	.header-info {
		font-size: 18rpx;
		gap: 8rpx;
	}

	.content-area {
		flex-direction: row;
		height: calc(100vh - 72rpx);
		min-height: calc(100vh - 72rpx);
	}

	.agenda-sidebar {
		width: 280rpx;
		height: 100%;
		max-height: none;
		border-right: 1rpx solid #e5e7eb;
		border-bottom: none;
	}



	.agenda-list {
		padding: 10rpx;
		max-height: none;
	}

	.agenda-item {
		margin-bottom: 10rpx;
		border-radius: 8rpx;
	}

	.agenda-item-header {
		padding: 12rpx 16rpx;
	}

	.agenda-item-title {
		font-size: 20rpx;
	}

	.agenda-item-content {
		padding: 14rpx;
	}

	.agenda-item-text {
		font-size: 18rpx;
		line-height: 1.5;
	}

	.materials-section {
		margin-top: 12rpx;
		padding: 0 10rpx 12rpx;
	}

	.material-item {
		padding: 12rpx;
	}

	.material-name {
		font-size: 18rpx;
	}

	.material-size {
		font-size: 14rpx;
	}

	.material-download {
		padding: 4rpx 8rpx;
		font-size: 14rpx;
	}

	.main-content {
		flex: 1;
		height: 100%;
		min-height: 0;
	}

	.toolbar {
		padding: 10rpx 16rpx;
		gap: 8rpx;
		flex-direction: column;
		align-items: flex-start;
	}

	.toolbar-row {
		gap: 8rpx;
	}

	.toolbar-left {
		display: flex;
		align-items: center;
		gap: 6rpx;
		flex-shrink: 1;
		flex-wrap: nowrap;
		justify-content: flex-start;
		flex: 1;
	}

	.toolbar-right {
		gap: 6rpx;
		flex-shrink: 0;
	}

	.toolbar-item {
		padding: 6rpx 10rpx;
		font-size: 16rpx;
		gap: 3rpx;
		min-width: auto;
		flex-shrink: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		white-space: nowrap;
	}

	.toolbar-label {
		font-size: 16rpx;
		white-space: nowrap;
		font-weight: 500;
	}

	.toolbar-icon {
		font-size: 18rpx;
	}

	.counter {
		font-size: 16rpx;
		padding: 4rpx 10rpx;
		flex-shrink: 0;
		margin: 0 6rpx;
	}

	.zoom-control-dropdown {
		padding: 6rpx 10rpx;
		font-size: 16rpx;
		gap: 3rpx;
		flex-shrink: 0;
		white-space: nowrap;
	}

	.zoom-control-text {
		font-size: 16rpx;
		white-space: nowrap;
	}

	.dropdown-icon {
		font-size: 14rpx;
	}

	.content-placeholder {
		padding: 20rpx;
		min-height: 0;
	}

	.placeholder-icon {
		font-size: 80rpx;
		margin-bottom: 16rpx;
	}

	.placeholder-text {
		font-size: 18rpx;
		line-height: 1.4;
		text-align: center;
	}

	.pdf-error {
		padding: 20rpx;
		min-height: 0;
	}

	.error-icon {
		font-size: 80rpx;
		margin-bottom: 16rpx;
	}

	.error-text {
		font-size: 22rpx;
	}

	.error-subtext {
		font-size: 16rpx;
		line-height: 1.4;
	}

	.error-button {
		padding: 8rpx 16rpx;
		font-size: 16rpx;
		margin-top: 8rpx;
	}

	.agenda-content {
		padding: 20rpx;
		min-height: 0;
	}

	.agenda-content-header {
		padding: 12rpx 16rpx;
		flex-wrap: nowrap;
		gap: 8rpx;
	}

	.agenda-content-title {
		font-size: 22rpx;
		flex: 1;
	}

	.agenda-content-status {
		font-size: 16rpx;
		padding: 4rpx 10rpx;
	}

	.agenda-content-body {
		padding: 20rpx;
	}

	.agenda-content-text {
		font-size: 18rpx;
		margin-bottom: 16rpx;
		line-height: 1.6;
	}



	.agenda-content-footer {
		padding: 12rpx 16rpx;
	}

	.agenda-content-note {
		font-size: 14rpx;
		margin-top: 10rpx;
		padding-top: 10rpx;
		line-height: 1.4;
	}

	.zoom-feedback {
		padding: 12rpx 24rpx;
		font-size: 22rpx;
	}
}

/* 缩放反馈样式 */
.zoom-feedback {
	position: fixed;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	background-color: rgba(0, 0, 0, 0.8);
	color: white;
	padding: 20rpx 40rpx;
	border-radius: 25rpx;
	font-size: 32rpx;
	font-weight: 600;
	z-index: 9999;
	animation: zoomFeedback 1s ease-out forwards;
	box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.3);
}

@keyframes zoomFeedback {
	0% {
		opacity: 0;
		transform: translate(-50%, -50%) scale(0.8);
	}

	20% {
		opacity: 1;
		transform: translate(-50%, -50%) scale(1);
	}

	80% {
		opacity: 1;
		transform: translate(-50%, -50%) scale(1);
	}

	100% {
		opacity: 0;
		transform: translate(-50%, -50%) scale(0.8);
	}
}
</style>