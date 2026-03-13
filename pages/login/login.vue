<template>
	<view class="login-container">
		<view class="login-header">
				<view class="logo">📅</view>
				<view class="app-name">无纸化会议</view>
				<view class="app-desc">绿色高效的会议管理解决方案</view>
			</view>
		
		<view class="login-form">
			<view class="form-item">
				<view class="form-label">用户名</view>
				<view class="form-input-container">
					<text class="input-icon">👤</text>
					<input type="text" v-model="username" class="form-input" placeholder="请输入用户名" placeholder-class="placeholder-text" />
				</view>
			</view>
			
			<view class="form-item">
				<view class="form-label">密码</view>
				<view class="form-input-container">
					<text class="input-icon">🔒</text>
					<input type="password" v-model="password" class="form-input" placeholder="请输入密码" placeholder-class="placeholder-text" />
				</view>
			</view>
			
			<view class="form-actions">
				<view class="remember-container">
					<checkbox :checked="rememberMe" @change="rememberMe = !rememberMe" class="checkbox" />
					<text class="remember-text">记住我</text>
				</view>
				<text class="forgot-password">忘记密码？</text>
			</view>
			
			<button type="primary" class="login-button" @click="login">登录</button>
		</view>
		
		<view class="login-footer">
			<text class="copyright">© 2026 会议管理系统</text>
			<text class="version">版本 1.0.0</text>
		</view>
	</view>
</template>

<script>
export default {
	data() {
		return {
			username: '',
			password: '',
			rememberMe: false
		}
	},
	methods: {
		login() {
			// 验证输入
			if (!this.username || !this.password) {
				uni.showToast({
					title: '请输入用户名和密码',
					icon: 'none'
				});
				return;
			}
			
			// 显示加载提示
			uni.showLoading({
				title: '登录中...'
			});
			
			// 实际登录API调用
			uni.request({
				url: 'http://192.169.1.101:19098/paperless/portal/login',
				method: 'POST',
				data: {
					username: this.username,
					password: this.password
				},
				header: {
					'Content-Type': 'application/json'
				},
				success: (res) => {
					if (res.statusCode === 200 && res.data && res.data.token) {
						// 存储登录状态和token
						uni.setStorageSync('isLoggedIn', true);
						uni.setStorageSync('username', this.username);
						uni.setStorageSync('token', res.data.token);
						
						// 跳转到会议列表页面
						uni.switchTab({
							url: '/pages/index/index'
						});
					} else {
						// 登录失败
						uni.showToast({
							title: res.data && res.data.message || '登录失败，请检查用户名和密码',
							icon: 'none'
						});
					}
				},
				fail: (err) => {
					console.error('登录请求失败:', err);
					uni.showToast({
						title: '网络错误，请稍后重试',
						icon: 'none'
					});
				},
				complete: () => {
					// 隐藏加载提示
					uni.hideLoading();
				}
			});
		},
		loginWithWechat() {
			uni.showToast({
				title: '微信登录功能开发中',
				icon: 'none'
			});
		},
		loginWithPhone() {
			uni.showToast({
				title: '手机号登录功能开发中',
				icon: 'none'
			});
		}
	}
}
</script>

<style>
.login-container {
	width: 100%;
	height: 100vh;
	background: linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 40rpx;
	box-sizing: border-box;
	position: relative;
	overflow: hidden;
}

/* 背景装饰 */
.login-container::before {
	content: '';
	position: absolute;
	top: -50%;
	left: -50%;
	width: 200%;
	height: 200%;
	background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 70%);
	animation: float 20s ease-in-out infinite;
}

@keyframes float {
	0%, 100% {
		transform: translate(0, 0) rotate(0deg);
	}
	25% {
		transform: translate(5%, 5%) rotate(90deg);
	}
	50% {
		transform: translate(0, 10%) rotate(180deg);
	}
	75% {
		transform: translate(-5%, 5%) rotate(270deg);
	}
}

.login-header {
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 90rpx;
	padding: 30rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%);
	border-radius: 32rpx;
	backdrop-filter: blur(20px);
	border: 2rpx solid rgba(255, 255, 255, 0.2);
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
	transition: all 0.3s ease;
}

.login-header:hover {
	transform: translateY(-8rpx);
	box-shadow: 0 12rpx 48rpx rgba(0, 0, 0, 0.15);
	border-color: rgba(255, 255, 255, 0.3);
}

.logo {
	font-size: 140rpx;
	margin-bottom: 35rpx;
	animation: pulse 2s infinite;
	filter: drop-shadow(0 8rpx 24rpx rgba(255, 255, 255, 0.3));
	transition: all 0.3s ease;
}

.logo:hover {
	transform: scale(1.1) rotate(5deg);
}

@keyframes pulse {
	0% {
		transform: scale(1);
		filter: drop-shadow(0 8rpx 24rpx rgba(255, 255, 255, 0.3));
	}
	50% {
		transform: scale(1.08);
		filter: drop-shadow(0 12rpx 32rpx rgba(76, 201, 240, 0.4));
	}
	100% {
		transform: scale(1);
		filter: drop-shadow(0 8rpx 24rpx rgba(255, 255, 255, 0.3));
	}
}

.app-name {
					font-size: 48rpx;
					font-weight: 700;
					color: #fff;
					margin-bottom: 20rpx;
					text-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.3);
					background: linear-gradient(135deg, #fff 0%, #f8f9fa 100%);
					-webkit-background-clip: text;
					-webkit-text-fill-color: transparent;
					background-clip: text;
					animation: glow 3s ease-in-out infinite alternate;
				}
				
				@keyframes glow {
					from {
						text-shadow: 0 4rpx 16rpx rgba(255, 255, 255, 0.3), 0 0 30rpx rgba(76, 201, 240, 0.2);
					}
					to {
						text-shadow: 0 6rpx 24rpx rgba(255, 255, 255, 0.5), 0 0 40rpx rgba(76, 201, 240, 0.4);
					}
				}

.app-desc {
	font-size: 26rpx;
	color: rgba(255, 255, 255, 0.9);
	margin-top: 5rpx;
	font-weight: 400;
	text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.2);
	transition: all 0.3s ease;
}

.login-header:hover .app-desc {
	transform: translateY(-4rpx);
	color: rgba(255, 255, 255, 1);
}

.login-form {
	width: 100%;
	max-width: 400rpx;
	background: rgba(255, 255, 255, 0.95);
	border-radius: 24rpx;
	padding: 50rpx;
	box-shadow: 0 12rpx 48rpx rgba(0, 0, 0, 0.15);
	backdrop-filter: blur(20px);
	position: relative;
	z-index: 1;
	transition: all 0.3s ease;
}

.login-form:hover {
	transform: translateY(-4rpx);
	box-shadow: 0 16rpx 56rpx rgba(0, 0, 0, 0.2);
}

.form-item {
	margin-bottom: 30rpx;
}

.form-label {
	font-size: 28rpx;
	font-weight: 500;
	color: #333;
	margin-bottom: 10rpx;
}

.form-input-container {
	display: flex;
	align-items: center;
	background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
	border-radius: 16rpx;
	padding: 0 24rpx;
	transition: all 0.3s ease;
	border: 2rpx solid transparent;
}

.form-input-container:focus-within {
	background: #fff;
	border-color: #4361ee;
	box-shadow: 0 0 0 4rpx rgba(67, 97, 238, 0.1);
	transform: translateY(-2rpx);
}

.input-icon {
	font-size: 32rpx;
	margin-right: 16rpx;
	color: #666;
	transition: all 0.3s ease;
}

.form-input-container:focus-within .input-icon {
	color: #4361ee;
	transform: scale(1.1);
}

.form-input {
	flex: 1;
	height: 90rpx;
	font-size: 28rpx;
	color: #333;
	font-weight: 500;
}

.placeholder-text {
	color: #999;
}

.form-actions {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 40rpx;
}

.remember-container {
	display: flex;
	align-items: center;
}

.checkbox {
	transform: scale(1.2);
	margin-right: 10rpx;
}

.remember-text {
	font-size: 24rpx;
	color: #666;
}

.forgot-password {
	font-size: 24rpx;
	color: #667eea;
	text-decoration: underline;
}

.login-button {
	width: 100%;
	height: 96rpx;
	background: linear-gradient(135deg, #4361ee 0%, #3a0ca3 100%);
	color: #fff;
	font-size: 32rpx;
	font-weight: 600;
	border-radius: 20rpx;
	margin-bottom: 30rpx;
	transition: all 0.4s ease;
	position: relative;
	overflow: hidden;
	border: none;
}

.login-button::before {
	content: '';
	position: absolute;
	top: 0;
	left: -100%;
	width: 100%;
	height: 100%;
	background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
	transition: all 0.6s ease;
}

.login-button:hover::before {
	left: 100%;
}

.login-button:hover {
	transform: translateY(-4rpx);
	box-shadow: 0 8rpx 24rpx rgba(67, 97, 238, 0.4);
}

.login-button:active {
	transform: translateY(0);
	box-shadow: 0 4rpx 12rpx rgba(67, 97, 238, 0.3);
}

.login-footer {
	position: absolute;
	bottom: 40rpx;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 10rpx;
}

.copyright {
	font-size: 20rpx;
	color: rgba(255, 255, 255, 0.7);
}

.version {
	font-size: 18rpx;
	color: rgba(255, 255, 255, 0.5);
}
</style>