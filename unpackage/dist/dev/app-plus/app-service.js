if (typeof Promise !== "undefined" && !Promise.prototype.finally) {
  Promise.prototype.finally = function(callback) {
    const promise = this.constructor;
    return this.then(
      (value) => promise.resolve(callback()).then(() => value),
      (reason) => promise.resolve(callback()).then(() => {
        throw reason;
      })
    );
  };
}
;
if (typeof uni !== "undefined" && uni && uni.requireGlobal) {
  const global2 = uni.requireGlobal();
  ArrayBuffer = global2.ArrayBuffer;
  Int8Array = global2.Int8Array;
  Uint8Array = global2.Uint8Array;
  Uint8ClampedArray = global2.Uint8ClampedArray;
  Int16Array = global2.Int16Array;
  Uint16Array = global2.Uint16Array;
  Int32Array = global2.Int32Array;
  Uint32Array = global2.Uint32Array;
  Float32Array = global2.Float32Array;
  Float64Array = global2.Float64Array;
  BigInt64Array = global2.BigInt64Array;
  BigUint64Array = global2.BigUint64Array;
}
;
if (uni.restoreGlobal) {
  uni.restoreGlobal(Vue, weex, plus, setTimeout, clearTimeout, setInterval, clearInterval);
}
(function(vue) {
  "use strict";
  function formatAppLog(type, filename, ...args) {
    if (uni.__log__) {
      uni.__log__(type, filename, ...args);
    } else {
      console[type].apply(console, [...args, filename]);
    }
  }
  const baseUrl = "http://115.190.255.36:9090/paperless";
  const request = (url, options = {}) => {
    if (typeof url !== "string") {
      formatAppLog("error", "at utils/request.js:7", "请求URL必须是字符串:", url);
      return Promise.reject(new Error("请求URL必须是字符串"));
    }
    const completeUrl = url.startsWith("http") ? url : baseUrl + url;
    formatAppLog("log", "at utils/request.js:11", "请求URL:", completeUrl);
    formatAppLog("log", "at utils/request.js:12", "请求参数:", options);
    return new Promise((resolve, reject) => {
      uni.request({
        url: completeUrl,
        method: options.method || "GET",
        data: options.data || {},
        header: {
          "Content-Type": "application/json",
          ...options.header
        },
        success: (res) => {
          formatAppLog("log", "at utils/request.js:24", "请求成功:", res);
          if (res.statusCode === 200) {
            resolve(res.data);
          } else {
            reject(res);
          }
        },
        fail: (err) => {
          formatAppLog("log", "at utils/request.js:32", "请求失败:", err);
          reject(err);
        },
        complete: (res) => {
          formatAppLog("log", "at utils/request.js:36", "请求完成:", res);
          options.complete && options.complete(res);
        }
      });
    });
  };
  const _export_sfc = (sfc, props) => {
    const target = sfc.__vccOpts || sfc;
    for (const [key, val] of props) {
      target[key] = val;
    }
    return target;
  };
  const _sfc_main$5 = {
    data() {
      return {
        tabs: [
          {
            name: "党组、主席会议"
          },
          {
            name: "工作例会"
          },
          {
            name: "其他会议"
          }
        ],
        activeTab: 0,
        meetings: [],
        allMeetings: [],
        // 存储所有标签页的会议数据
        totalMeetings: [0, 0, 0],
        // 存储每个标签页的总会议数
        pagination: {
          pageNum: [1, 1, 1],
          // 每个标签页的当前页码
          loading: [false, false, false],
          // 每个标签页的加载状态
          hasMore: [true, true, true]
          // 每个标签页是否有更多数据
        },
        deviceId: ""
        // 设备ID
      };
    },
    onLoad() {
      this.deviceId = uni.getStorageSync("deviceId") || "";
      this.loadMeetings();
    },
    methods: {
      switchTab(index) {
        this.activeTab = index;
        if (!this.allMeetings[index]) {
          this.pagination.pageNum[index] = 1;
          this.loadTabData(index, 1).then(() => {
            this.meetings = this.allMeetings[index] || [];
          });
        } else {
          this.meetings = this.allMeetings[index] || [];
        }
      },
      // 封装请求函数获取会议列表
      getMeetings(params, pageNum = 1) {
        return request("/portal/meetingInfo/portalList", {
          data: {
            pageNum,
            pageSize: 8,
            ...params
          },
          header: {
            "Device-Id": this.deviceId
          }
        });
      },
      // 获取指定标签页的会议数据
      loadTabData(tabIndex, pageNum = 1) {
        const meetingType = tabIndex + 1;
        this.pagination.loading[tabIndex] = true;
        return this.getMeetings({ meetingType }, pageNum).then((res) => {
          if (res && res.data && res.data.rows) {
            this.totalMeetings[tabIndex] = res.data.total || 0;
            const formattedData = res.data.rows.map((item) => ({
              id: item.id || item.meetingId,
              // 会议ID，兼容不同字段名
              title: item.name,
              meetingStartTime: item.meetingStartTime,
              meetingEndTime: item.meetingEndTime,
              meetingStatus: item.meetingStatus,
              // 会议状态
              createUserName: item.createUserName,
              createTime: item.createTime,
              content: item.content,
              meetingType: item.meetingType,
              // 会议类型：1党组、主席会议，2工作例会，3其他会议
              mainAgendaList: item.mainAgendaList || [],
              meetingAgendaFile: item.meetingAgendaFile
            }));
            if (pageNum === 1) {
              this.allMeetings[tabIndex] = formattedData;
            } else {
              if (!this.allMeetings[tabIndex]) {
                this.allMeetings[tabIndex] = [];
              }
              this.allMeetings[tabIndex] = [...this.allMeetings[tabIndex], ...formattedData];
            }
            const currentLength = this.allMeetings[tabIndex].length;
            this.pagination.hasMore[tabIndex] = currentLength < this.totalMeetings[tabIndex];
          } else {
            if (pageNum === 1) {
              this.allMeetings[tabIndex] = [];
            }
            this.pagination.hasMore[tabIndex] = false;
          }
          return res;
        }).catch((err) => {
          formatAppLog("error", "at pages/index/index.vue:199", `获取标签页${tabIndex}会议数据失败:`, err);
          if (pageNum === 1) {
            this.allMeetings[tabIndex] = [];
          }
          return err;
        }).finally(() => {
          this.pagination.loading[tabIndex] = false;
        });
      },
      loadMeetings() {
        const currentTab = this.activeTab;
        this.pagination.pageNum[currentTab] = 1;
        this.loadTabData(currentTab, 1).then(() => {
          this.meetings = this.allMeetings[currentTab] || [];
        }).catch((err) => {
          formatAppLog("error", "at pages/index/index.vue:221", "获取会议列表失败:", err);
          this.meetings = [];
          uni.showToast({
            title: "获取会议列表失败",
            icon: "none"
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
            return { status: "pending", text: "未开始", class: "pending" };
          case 1:
            return { status: "ongoing", text: "会议中", class: "ongoing" };
          case 2:
            return { status: "ended", text: "会议结束", class: "ended" };
          default:
            return { status: "pending", text: "未开始", class: "pending" };
        }
      },
      // 显示会议详情
      showMeetingDetail(meeting) {
        this.navigateToDetail(meeting);
      },
      // 加载更多数据
      loadMore() {
        const currentTab = this.activeTab;
        const nextPage = this.pagination.pageNum[currentTab] + 1;
        this.pagination.pageNum[currentTab] = nextPage;
        this.loadTabData(currentTab, nextPage).then(() => {
          this.meetings = this.allMeetings[currentTab] || [];
        }).catch((err) => {
          formatAppLog("error", "at pages/index/index.vue:270", "加载更多数据失败:", err);
          this.pagination.pageNum[currentTab] = nextPage - 1;
          uni.showToast({
            title: "加载更多数据失败",
            icon: "none"
          });
        });
      },
      // 获取设备ID
      getDeviceId() {
        this.deviceId = uni.getStorageSync("deviceId") || "";
        if (this.deviceId) {
          uni.showModal({
            title: "设备信息",
            content: `设备id：${this.deviceId}`,
            showCancel: true,
            cancelText: "取消",
            confirmText: "复制设备ID",
            success: (res) => {
              if (res.confirm) {
                uni.setClipboardData({
                  data: this.deviceId,
                  success: function() {
                    uni.showToast({
                      title: "设备ID已复制",
                      icon: "success"
                    });
                  }
                });
              }
            }
          });
        } else {
          uni.showToast({
            title: "获取设备ID失败",
            icon: "none"
          });
        }
      }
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
      // 		__f__('log','at pages/index/index.vue:327','当前版本:', currentVersion);
      // 		__f__('log','at pages/index/index.vue:328','最新版本:', latestVersion);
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
      // 								__f__('log','at pages/index/index.vue:399','安装成功:', installResult);
      // 								// 安装成功后重启应用
      // 								plus.runtime.restart();
      // 							}, (error) => {
      // 								__f__('log','at pages/index/index.vue:403','安装失败:', error);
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
      // 				__f__('log','at pages/index/index.vue:429','下载进度:', progress + '%');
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
      // 		__f__('log','at pages/index/index.vue:471','版本名称:', info.version);
      // 		__f__('log','at pages/index/index.vue:472','版本号:', info.versionCode);
      // 		uni.showModal({
      // 			title: '版本信息',
      // 			content: `版本名称: ${info.version}\n版本号: ${info.versionCode}`,
      // 			confirmText: '确定'
      // 		});
      // 	});
      // }
    }
  };
  function _sfc_render$4(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "container" }, [
      vue.createElementVNode("view", { class: "top-nav" }, [
        vue.createElementVNode("view", { class: "nav-title" }, "无纸化会议"),
        vue.createElementVNode("view", { class: "nav-actions" }, [
          vue.createElementVNode("view", {
            class: "action-button",
            onClick: _cache[0] || (_cache[0] = (...args) => $options.getDeviceId && $options.getDeviceId(...args))
          }, " 获取设备ID ")
        ])
      ]),
      vue.createElementVNode("view", { class: "tab-container" }, [
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($data.tabs, (tab, index) => {
            return vue.openBlock(), vue.createElementBlock("view", {
              key: index,
              class: vue.normalizeClass(["tab-item", { active: $data.activeTab === index }]),
              onClick: ($event) => $options.switchTab(index)
            }, vue.toDisplayString(tab.name), 11, ["onClick"]);
          }),
          128
          /* KEYED_FRAGMENT */
        ))
      ]),
      vue.createElementVNode("view", { class: "meeting-list" }, [
        vue.createElementVNode(
          "scroll-view",
          {
            "scroll-y": "true",
            class: "scroll-view",
            onScrolltolower: _cache[1] || (_cache[1] = (...args) => $options.loadMore && $options.loadMore(...args))
          },
          [
            $data.meetings.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "no-meeting"
            }, [
              vue.createElementVNode("view", { class: "no-meeting-icon" }, [
                vue.createElementVNode("text", { class: "icon" }, "📋")
              ]),
              vue.createElementVNode("text", { class: "no-meeting-text" }, "暂无会议")
            ])) : (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              { key: 1 },
              vue.renderList($data.meetings, (meeting, index) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "meeting-item",
                  key: index
                }, [
                  vue.createElementVNode(
                    "view",
                    {
                      class: vue.normalizeClass(["meeting-status-badge", $options.getMeetingStatus(meeting).class])
                    },
                    vue.toDisplayString($options.getMeetingStatus(meeting).text),
                    3
                    /* TEXT, CLASS */
                  ),
                  vue.createElementVNode("view", { class: "meeting-content" }, [
                    vue.createElementVNode(
                      "view",
                      { class: "meeting-title" },
                      vue.toDisplayString(meeting.title),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode("view", { class: "meeting-time" }, [
                      vue.createElementVNode("text", { class: "time-icon" }, "🕒"),
                      vue.createTextVNode(
                        " 会议时间 " + vue.toDisplayString(meeting.meetingStartTime) + " - " + vue.toDisplayString(meeting.meetingEndTime),
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createElementVNode("view", { class: "meeting-info" }, [
                      vue.createElementVNode(
                        "text",
                        { class: "info-text" },
                        "创建人：" + vue.toDisplayString(meeting.createUserName),
                        1
                        /* TEXT */
                      )
                    ])
                  ]),
                  vue.createElementVNode("view", { class: "meeting-action" }, [
                    vue.createElementVNode("view", {
                      class: "action-button",
                      onClick: ($event) => $options.showMeetingDetail(meeting)
                    }, " 进入会议 ", 8, ["onClick"])
                  ])
                ]);
              }),
              128
              /* KEYED_FRAGMENT */
            )),
            $data.pagination.loading[$data.activeTab] ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 2,
              class: "loading-more"
            }, [
              vue.createElementVNode("view", { class: "loading-spinner" }),
              vue.createElementVNode("text", null, "加载中...")
            ])) : !$data.pagination.hasMore[$data.activeTab] && $data.meetings.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 3,
              class: "no-more"
            }, [
              vue.createElementVNode("text", null, "没有更多数据了")
            ])) : vue.createCommentVNode("v-if", true)
          ],
          32
          /* NEED_HYDRATION */
        )
      ])
    ]);
  }
  const PagesIndexIndex = /* @__PURE__ */ _export_sfc(_sfc_main$5, [["render", _sfc_render$4], ["__file", "E:/2_14/uMettings/pages/index/index.vue"]]);
  const _sfc_main$4 = {
    data() {
      return {
        meeting: {
          title: "",
          time: "",
          location: "",
          type: "",
          mainAgendaList: [],
          materials: [],
          status: "pending"
          // pending: 待召开, ongoing: 进行中, ended: 已结束
        },
        currentPDF: null,
        currentPDFIndex: -1,
        currentSubIndex: -1,
        expandedAgendaIndex: -1,
        sidebarCollapsed: false,
        pdfLoading: false,
        pdfError: false,
        // PDF URL
        pdfUrl: "",
        iframeSrc: "",
        //请求地址
        baseUrl: "http://115.190.255.36:9090/paperless/file/",
        // baseUrl: 'http://192.168.1.252:19098/paperless/file/',
        // 设备ID
        deviceId: ""
      };
    },
    onLoad(options) {
      this.deviceId = uni.getStorageSync("deviceId") || "";
      if (options.id) {
        formatAppLog("log", "at pages/index/meeting-detail.vue:162", "调用 loadMeetingDetail 方法，ID:", options.id);
        this.loadMeetingDetail(options.id);
      } else if (options.title) {
        formatAppLog("log", "at pages/index/meeting-detail.vue:166", "使用传递的参数构建会议对象");
        this.meeting = {
          id: options.id ? decodeURIComponent(options.id) : "",
          title: decodeURIComponent(options.title),
          time: options.meetingStartTime ? decodeURIComponent(options.meetingStartTime) + " - " + decodeURIComponent(options.meetingEndTime) : decodeURIComponent(options.time),
          location: options.location ? decodeURIComponent(options.location) : "",
          type: options.meetingType ? decodeURIComponent(options.meetingType) : decodeURIComponent(options.type),
          status: options.meetingStatus ? this.getStatusById(decodeURIComponent(options.meetingStatus)) : this.getStatusByTime(decodeURIComponent(options.time)),
          mainAgendaList: options.mainAgendaList ? JSON.parse(decodeURIComponent(options.mainAgendaList)) : options.agenda ? JSON.parse(decodeURIComponent(options.agenda)) : ["1. 讨论议题一", "2. 讨论议题二", "3. 其他事项"],
          materials: options.materials ? JSON.parse(decodeURIComponent(options.materials)) : [{ name: "会议材料1.pdf", size: "2.5MB" }, { name: "会议材料2.docx", size: "1.8MB" }],
          meetingAgendaFile: options.meetingAgendaFile ? JSON.parse(decodeURIComponent(options.meetingAgendaFile)) : { fileName: "meeting_agenda.pdf", originFileName: "会议议程安排.pdf", size: 1024e3 }
        };
      } else {
        formatAppLog("log", "at pages/index/meeting-detail.vue:181", "使用模拟数据");
        this.loadMeetingDetail();
      }
    },
    methods: {
      // 将数字转换为中文数字
      toChineseNumber(num) {
        const chineseNumbers = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
        return chineseNumbers[num - 1] || num;
      },
      // Base64编码
      base64Encode(str) {
        if (typeof btoa !== "undefined") {
          return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => {
            return String.fromCharCode(parseInt(p1, 16));
          }));
        } else if (typeof Buffer !== "undefined") {
          return Buffer.from(str).toString("base64");
        } else {
          formatAppLog("error", "at pages/index/meeting-detail.vue:203", "Base64 encoding not supported");
          return str;
        }
      },
      goBack() {
        uni.navigateBack();
      },
      getStatusText(status) {
        const statusMap = {
          pending: "待召开",
          ongoing: "进行中",
          ended: "已结束"
        };
        return statusMap[status] || "未知状态";
      },
      // 根据会议状态ID获取会议状态
      getStatusById(statusId) {
        const statusMap = {
          "0": "pending",
          "1": "ongoing",
          "2": "ended"
        };
        return statusMap[statusId] || "pending";
      },
      // 根据当前时间计算会议状态
      getStatusByTime(meetingTime) {
        const now = /* @__PURE__ */ new Date();
        const meetingDate = new Date(meetingTime);
        const timeDiff = meetingDate - now;
        const hoursDiff = timeDiff / (1e3 * 60 * 60);
        if (hoursDiff > 0) {
          return "pending";
        } else if (hoursDiff > -2) {
          return "ongoing";
        } else {
          return "ended";
        }
      },
      loadMeetingDetail(id) {
        formatAppLog("log", "at pages/index/meeting-detail.vue:243", "进入 loadMeetingDetail 方法，ID:", id);
        uni.showLoading({
          title: "加载中..."
        });
        if (id) {
          formatAppLog("log", "at pages/index/meeting-detail.vue:253", "准备发送API请求，ID:", id);
          request(`/portal/meetingInfo/${id}`, {
            header: {
              "Device-Id": this.deviceId
            }
          }).then((res) => {
            formatAppLog("log", "at pages/index/meeting-detail.vue:260", "API请求成功，返回数据:", res);
            if (res && res.data) {
              const data = res.data;
              this.meeting = {
                id: data.id,
                title: data.name,
                time: data.meetingStartTime ? data.meetingStartTime + " - " + data.meetingEndTime : "",
                location: data.location || "",
                type: data.meetingType === 1 ? "党组、主席会议" : data.meetingType === 2 ? "工作例会" : "其他会议",
                status: this.getStatusById(data.meetingStatus),
                mainAgendaList: data.mainAgendaList || [],
                meetingAgendaFile: data.meetingAgendaFile || null,
                materials: data.meetingAgendaFile ? [{ name: data.meetingAgendaFile.originFileName, size: this.formatFileSize(data.meetingAgendaFile.size) }] : []
              };
              this.previewPDF(-1, -1);
            } else {
              formatAppLog("log", "at pages/index/meeting-detail.vue:279", "API返回数据格式错误:", res);
              uni.showToast({
                title: "获取会议详情失败",
                icon: "none"
              });
            }
          }).catch((err) => {
            formatAppLog("error", "at pages/index/meeting-detail.vue:287", "获取会议详情失败:", err);
            uni.showToast({
              title: "获取会议详情失败",
              icon: "none"
            });
          }).finally(() => {
            uni.hideLoading();
          });
        } else {
          formatAppLog("log", "at pages/index/meeting-detail.vue:300", "使用模拟数据");
          this.meeting = {
            title: "测试会议",
            time: "2026-02-15 09:00",
            location: "一号会议室",
            type: "党组、主席会议",
            status: "ended",
            mainAgendaList: [
              {
                id: "1",
                agendaName: "议题一",
                sortOrder: "1",
                level: "1",
                childrenAgendaList: [
                  {
                    id: "1-1",
                    agendaName: "第一会议",
                    sortOrder: "1",
                    level: "2"
                  },
                  {
                    id: "1-2",
                    agendaName: "测试会议一",
                    sortOrder: "2",
                    level: "2"
                  },
                  {
                    id: "1-3",
                    agendaName: "测试会议二",
                    sortOrder: "3",
                    level: "2"
                  }
                ]
              }
            ],
            materials: [
              { name: "年度工作计划草案.pdf", size: "2.5MB" },
              { name: "人事任免议案.docx", size: "1.8MB" }
            ],
            meetingAgendaFile: {
              fileName: "meeting_agenda.pdf",
              originFileName: "会议议程安排.pdf",
              size: 1024e3
            }
          };
          uni.hideLoading();
          this.previewPDF(-1, -1);
        }
      },
      // 格式化文件大小
      formatFileSize(size) {
        if (size < 1024) {
          return size + "B";
        } else if (size < 1024 * 1024) {
          return (size / 1024).toFixed(2) + "KB";
        } else {
          return (size / (1024 * 1024)).toFixed(2) + "MB";
        }
      },
      // 切换议题展开/收起状态
      toggleAgenda(mainIndex) {
        if (this.expandedAgendaIndex === mainIndex) {
          this.expandedAgendaIndex = -1;
        } else {
          this.expandedAgendaIndex = mainIndex;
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
        if (mainIndex === -1 && subIndex === -1) {
          this.expandedAgendaIndex = -1;
        }
        let fileName = "";
        if (mainIndex === -1 && subIndex === -1 && this.meeting.meetingAgendaFile) {
          if (this.meeting.meetingAgendaFile.fileName) {
            fileName = this.meeting.meetingAgendaFile.fileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:390", "使用meetingAgendaFile中的fileName:", fileName);
          } else if (this.meeting.meetingAgendaFile.originFileName) {
            fileName = this.meeting.meetingAgendaFile.originFileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:393", "使用meetingAgendaFile中的originFileName:", fileName);
          }
        } else {
          const mainItem = this.meeting.mainAgendaList[mainIndex];
          let currentItem = mainItem;
          if (subIndex !== -1 && mainItem.childrenAgendaList) {
            currentItem = mainItem.childrenAgendaList[subIndex];
          }
          if (currentItem.agendaFile && currentItem.agendaFile.fileName) {
            fileName = currentItem.agendaFile.fileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:409", "使用agendaFile中的fileName:", fileName);
          } else if (currentItem.fileName) {
            fileName = currentItem.fileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:412", "使用currentItem.fileName:", fileName);
          } else if (currentItem.originFileName) {
            fileName = currentItem.originFileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:415", "使用currentItem.originFileName:", fileName);
          } else if (currentItem.file && currentItem.file.fileName) {
            fileName = currentItem.file.fileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:418", "使用currentItem.file.fileName:", fileName);
          } else if (currentItem.file && currentItem.file.originFileName) {
            fileName = currentItem.file.originFileName;
            formatAppLog("log", "at pages/index/meeting-detail.vue:421", "使用currentItem.file.originFileName:", fileName);
          }
        }
        formatAppLog("log", "at pages/index/meeting-detail.vue:425", "最终获取到的fileName:", fileName);
        if (fileName) {
          const fullUrl = this.baseUrl + fileName;
          formatAppLog("log", "at pages/index/meeting-detail.vue:469", "构建的完整地址:", fullUrl);
          this.pdfUrl = fullUrl;
          const pdfjsPath = "/static/pdfjs/web/viewer.html";
          const fileParam = "?file=" + encodeURIComponent(fullUrl);
          const deviceIdParam = "&deviceId=" + uni.getStorageSync("deviceId") + "&fileName=" + fileName;
          if (typeof plus !== "undefined" && plus.io) {
            const localPdfjsPath = plus.io.convertLocalFileSystemURL(pdfjsPath);
            this.iframeSrc = localPdfjsPath + fileParam + deviceIdParam;
          } else {
            this.iframeSrc = pdfjsPath + fileParam + deviceIdParam;
          }
          formatAppLog("log", "at pages/index/meeting-detail.vue:488", "最终pdfUrl:", this.pdfUrl);
          formatAppLog("log", "at pages/index/meeting-detail.vue:489", "最终iframeSrc:", this.iframeSrc);
        } else {
          this.pdfUrl = "";
          this.iframeSrc = "";
          formatAppLog("log", "at pages/index/meeting-detail.vue:494", "未找到文件，清空pdfUrl和iframeSrc");
        }
        setTimeout(() => {
          this.currentPDF = "content-loaded";
          this.pdfLoading = false;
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
        if (!this.pdfUrl)
          return;
        if (typeof document !== "undefined") {
          const canvas = document.getElementById("pdfCanvas");
          if (!canvas)
            return;
          const ctx = canvas.getContext("2d");
          pdfjsLib.getDocument(this.pdfUrl).promise.then((pdf) => {
            formatAppLog("log", "at pages/index/meeting-detail.vue:531", "PDF加载成功，页数:", pdf.numPages);
            pdf.getPage(1).then((page) => {
              const viewport = page.getViewport({ scale: 1.5 });
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              const renderContext = {
                canvasContext: ctx,
                viewport
              };
              page.render(renderContext).promise.then(() => {
                formatAppLog("log", "at pages/index/meeting-detail.vue:548", "PDF渲染成功");
              }).catch((error) => {
                formatAppLog("error", "at pages/index/meeting-detail.vue:550", "PDF渲染失败:", error);
                this.pdfError = true;
              });
            }).catch((error) => {
              formatAppLog("error", "at pages/index/meeting-detail.vue:554", "获取PDF页面失败:", error);
              this.pdfError = true;
            });
          }).catch((error) => {
            formatAppLog("error", "at pages/index/meeting-detail.vue:558", "PDF加载失败:", error);
            this.pdfError = true;
          });
        } else {
          formatAppLog("log", "at pages/index/meeting-detail.vue:563", "非浏览器环境，使用默认PDF预览");
        }
      }
    }
  };
  function _sfc_render$3(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "container" }, [
      vue.createElementVNode("view", {
        class: "header",
        style: { "margin-bottom": "3rpx" }
      }, [
        vue.createElementVNode("view", {
          class: "back-button",
          onClick: _cache[0] || (_cache[0] = (...args) => $options.goBack && $options.goBack(...args))
        }, [
          vue.createElementVNode("text", { class: "back-icon" }, "←")
        ]),
        vue.createElementVNode(
          "view",
          { class: "header-title" },
          vue.toDisplayString($data.meeting.title),
          1
          /* TEXT */
        ),
        vue.createElementVNode("view", { class: "header-info" }, [
          vue.createElementVNode(
            "text",
            { class: "header-info-item" },
            vue.toDisplayString($data.meeting.time),
            1
            /* TEXT */
          )
        ])
      ]),
      vue.createElementVNode("view", { class: "content-area" }, [
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["agenda-sidebar", { collapsed: $data.sidebarCollapsed }])
          },
          [
            vue.createElementVNode("view", {
              class: "sidebar-toggle",
              onClick: _cache[1] || (_cache[1] = (...args) => $options.toggleSidebar && $options.toggleSidebar(...args))
            }, [
              vue.createElementVNode("image", {
                class: "toggle-icon",
                src: $data.sidebarCollapsed ? "../../static/show.png" : "../../static/hide.png",
                mode: "aspectFit"
              }, null, 8, ["src"])
            ]),
            $data.meeting.meetingAgendaFile ? (vue.openBlock(), vue.createElementBlock(
              "view",
              {
                key: 0,
                class: vue.normalizeClass(["agenda-item", { active: $data.currentPDFIndex === -1 && $data.currentSubIndex === -1 }])
              },
              [
                vue.createElementVNode("view", {
                  class: "agenda-item-header",
                  onClick: _cache[2] || (_cache[2] = ($event) => $options.previewPDF(-1, -1))
                }, [
                  vue.createElementVNode("text", { class: "agenda-item-title" }, "会议议程安排")
                ])
              ],
              2
              /* CLASS */
            )) : vue.createCommentVNode("v-if", true),
            vue.createElementVNode("view", { class: "agenda-list" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($data.meeting.mainAgendaList, (mainItem, mainIndex) => {
                  return vue.openBlock(), vue.createElementBlock(
                    "view",
                    {
                      key: mainItem.id,
                      class: vue.normalizeClass(["agenda-item", { active: $data.expandedAgendaIndex === mainIndex }])
                    },
                    [
                      vue.createElementVNode("view", {
                        class: "agenda-item-header",
                        onClick: ($event) => $options.toggleAgenda(mainIndex)
                      }, [
                        vue.createElementVNode(
                          "text",
                          { class: "agenda-item-title" },
                          "议题" + vue.toDisplayString(mainIndex + 1),
                          1
                          /* TEXT */
                        ),
                        vue.createElementVNode(
                          "text",
                          {
                            class: vue.normalizeClass(["agenda-item-arrow", { rotated: $data.expandedAgendaIndex === mainIndex }])
                          },
                          "△",
                          2
                          /* CLASS */
                        )
                      ], 8, ["onClick"]),
                      vue.createElementVNode(
                        "view",
                        {
                          class: vue.normalizeClass(["agenda-item-content", { expanded: $data.expandedAgendaIndex === mainIndex }])
                        },
                        [
                          mainItem.childrenAgendaList && mainItem.childrenAgendaList.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                            key: 0,
                            class: "sub-agenda-list"
                          }, [
                            (vue.openBlock(true), vue.createElementBlock(
                              vue.Fragment,
                              null,
                              vue.renderList(mainItem.childrenAgendaList, (subItem, subIndex) => {
                                return vue.openBlock(), vue.createElementBlock(
                                  "view",
                                  {
                                    key: subItem.id,
                                    class: vue.normalizeClass(["sub-agenda-item", { active: $data.currentPDFIndex === mainIndex && $data.currentSubIndex === subIndex }])
                                  },
                                  [
                                    vue.createElementVNode("view", {
                                      class: "sub-agenda-item-header",
                                      onClick: ($event) => $options.previewPDF(mainIndex, subIndex)
                                    }, [
                                      vue.createElementVNode(
                                        "text",
                                        { class: "sub-agenda-item-title" },
                                        "(" + vue.toDisplayString($options.toChineseNumber(subIndex + 1)) + ") " + vue.toDisplayString(subItem.agendaName),
                                        1
                                        /* TEXT */
                                      )
                                    ], 8, ["onClick"])
                                  ],
                                  2
                                  /* CLASS */
                                );
                              }),
                              128
                              /* KEYED_FRAGMENT */
                            ))
                          ])) : (vue.openBlock(), vue.createElementBlock("view", {
                            key: 1,
                            class: "no-sub-agenda"
                          }, [
                            vue.createElementVNode("text", { class: "no-sub-agenda-text" }, "无子议题")
                          ]))
                        ],
                        2
                        /* CLASS */
                      )
                    ],
                    2
                    /* CLASS */
                  );
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ],
          2
          /* CLASS */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["main-content", { expanded: $data.sidebarCollapsed }])
          },
          [
            !$data.currentPDF ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "content-placeholder"
            }, [
              vue.createElementVNode("text", { class: "placeholder-icon" }, "📄"),
              vue.createElementVNode("text", { class: "placeholder-text" }, "请点击左侧议题查看PDF内容")
            ])) : (vue.openBlock(), vue.createElementBlock("view", {
              key: 1,
              class: "pdf-preview"
            }, [
              $data.pdfLoading ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "pdf-loading"
              }, [
                vue.createElementVNode("view", { class: "loading-spinner" }),
                vue.createElementVNode("text", { class: "loading-text" }, "加载PDF中..."),
                vue.createElementVNode("text", { class: "loading-subtext" }, "正在处理PDF文档，请稍候...")
              ])) : $data.pdfError ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 1,
                class: "pdf-error"
              }, [
                vue.createElementVNode("text", { class: "error-icon" }, "❌"),
                vue.createElementVNode("text", { class: "error-text" }, "加载失败"),
                vue.createElementVNode("text", { class: "error-subtext" }, "无法加载PDF文档，请重试"),
                vue.createElementVNode("view", {
                  class: "error-button",
                  onClick: _cache[3] || (_cache[3] = (...args) => $options.retryLoading && $options.retryLoading(...args))
                }, "重新加载")
              ])) : !$data.pdfUrl ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 2,
                class: "pdf-error"
              }, [
                vue.createElementVNode("text", { class: "error-icon" }, "📄"),
                vue.createElementVNode("text", { class: "error-text" }, "无PDF文件"),
                vue.createElementVNode("text", { class: "error-subtext" }, "当前议题没有关联的PDF文件")
              ])) : (vue.openBlock(), vue.createElementBlock("view", {
                key: 3,
                class: "pdf-content"
              }, [
                vue.createElementVNode("view", { class: "pdf-header" }, [
                  vue.createElementVNode("text", { class: "pdf-title" }, [
                    $data.currentPDFIndex === -1 && $data.currentSubIndex === -1 ? (vue.openBlock(), vue.createElementBlock(
                      vue.Fragment,
                      { key: 0 },
                      [
                        vue.createTextVNode(" 会议议程安排 ")
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : $data.currentSubIndex === -1 ? (vue.openBlock(), vue.createElementBlock(
                      vue.Fragment,
                      { key: 1 },
                      [
                        vue.createTextVNode(
                          " 议题" + vue.toDisplayString($data.currentPDFIndex + 1) + ": " + vue.toDisplayString($data.meeting.mainAgendaList[$data.currentPDFIndex].agendaName),
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : (vue.openBlock(), vue.createElementBlock(
                      vue.Fragment,
                      { key: 2 },
                      [
                        vue.createTextVNode(
                          " 议题" + vue.toDisplayString($data.currentPDFIndex + 1) + "-子议题" + vue.toDisplayString($data.currentSubIndex + 1) + ": " + vue.toDisplayString($data.meeting.mainAgendaList[$data.currentPDFIndex].childrenAgendaList[$data.currentSubIndex].agendaName),
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    ))
                  ])
                ]),
                vue.createElementVNode("view", { class: "pdf-body" }, [
                  vue.createElementVNode("iframe", {
                    src: $data.iframeSrc,
                    style: { "width": "100%", "height": "100%", "border": "none" }
                  }, null, 8, ["src"])
                ])
              ]))
            ]))
          ],
          2
          /* CLASS */
        )
      ])
    ]);
  }
  const PagesIndexMeetingDetail = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["render", _sfc_render$3], ["__file", "E:/2_14/uMettings/pages/index/meeting-detail.vue"]]);
  const _sfc_main$3 = {
    data() {
      return {
        username: "",
        password: "",
        rememberMe: false
      };
    },
    methods: {
      login() {
        if (!this.username || !this.password) {
          uni.showToast({
            title: "请输入用户名和密码",
            icon: "none"
          });
          return;
        }
        uni.showLoading({
          title: "登录中..."
        });
        uni.request({
          url: "http://192.169.1.101:19098/paperless/portal/login",
          method: "POST",
          data: {
            username: this.username,
            password: this.password
          },
          header: {
            "Content-Type": "application/json"
          },
          success: (res) => {
            if (res.statusCode === 200 && res.data && res.data.token) {
              uni.setStorageSync("isLoggedIn", true);
              uni.setStorageSync("username", this.username);
              uni.setStorageSync("token", res.data.token);
              uni.switchTab({
                url: "/pages/index/index"
              });
            } else {
              uni.showToast({
                title: res.data && res.data.message || "登录失败，请检查用户名和密码",
                icon: "none"
              });
            }
          },
          fail: (err) => {
            formatAppLog("error", "at pages/login/login.vue:100", "登录请求失败:", err);
            uni.showToast({
              title: "网络错误，请稍后重试",
              icon: "none"
            });
          },
          complete: () => {
            uni.hideLoading();
          }
        });
      },
      loginWithWechat() {
        uni.showToast({
          title: "微信登录功能开发中",
          icon: "none"
        });
      },
      loginWithPhone() {
        uni.showToast({
          title: "手机号登录功能开发中",
          icon: "none"
        });
      }
    }
  };
  function _sfc_render$2(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "login-container" }, [
      vue.createElementVNode("view", { class: "login-header" }, [
        vue.createElementVNode("view", { class: "logo" }, "📅"),
        vue.createElementVNode("view", { class: "app-name" }, "无纸化会议"),
        vue.createElementVNode("view", { class: "app-desc" }, "绿色高效的会议管理解决方案")
      ]),
      vue.createElementVNode("view", { class: "login-form" }, [
        vue.createElementVNode("view", { class: "form-item" }, [
          vue.createElementVNode("view", { class: "form-label" }, "用户名"),
          vue.createElementVNode("view", { class: "form-input-container" }, [
            vue.createElementVNode("text", { class: "input-icon" }, "👤"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "text",
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $data.username = $event),
                class: "form-input",
                placeholder: "请输入用户名",
                "placeholder-class": "placeholder-text"
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $data.username]
            ])
          ])
        ]),
        vue.createElementVNode("view", { class: "form-item" }, [
          vue.createElementVNode("view", { class: "form-label" }, "密码"),
          vue.createElementVNode("view", { class: "form-input-container" }, [
            vue.createElementVNode("text", { class: "input-icon" }, "🔒"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "password",
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $data.password = $event),
                class: "form-input",
                placeholder: "请输入密码",
                "placeholder-class": "placeholder-text"
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $data.password]
            ])
          ])
        ]),
        vue.createElementVNode("view", { class: "form-actions" }, [
          vue.createElementVNode("view", { class: "remember-container" }, [
            vue.createElementVNode("checkbox", {
              checked: $data.rememberMe,
              onChange: _cache[2] || (_cache[2] = ($event) => $data.rememberMe = !$data.rememberMe),
              class: "checkbox"
            }, null, 40, ["checked"]),
            vue.createElementVNode("text", { class: "remember-text" }, "记住我")
          ]),
          vue.createElementVNode("text", { class: "forgot-password" }, "忘记密码？")
        ]),
        vue.createElementVNode("button", {
          type: "primary",
          class: "login-button",
          onClick: _cache[3] || (_cache[3] = (...args) => $options.login && $options.login(...args))
        }, "登录")
      ]),
      vue.createElementVNode("view", { class: "login-footer" }, [
        vue.createElementVNode("text", { class: "copyright" }, "© 2026 会议管理系统"),
        vue.createElementVNode("text", { class: "version" }, "版本 1.0.0")
      ])
    ]);
  }
  const PagesLoginLogin = /* @__PURE__ */ _export_sfc(_sfc_main$3, [["render", _sfc_render$2], ["__file", "E:/2_14/uMettings/pages/login/login.vue"]]);
  const _sfc_main$2 = {
    data() {
      return {
        currentVersion: ""
      };
    },
    onLoad() {
      this.currentVersion = plus.runtime.version;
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
  function _sfc_render$1(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "container" }, [
      vue.createElementVNode("button", {
        onClick: _cache[0] || (_cache[0] = (...args) => _ctx.checkUpdate && _ctx.checkUpdate(...args))
      }, "检查更新"),
      vue.createElementVNode(
        "text",
        null,
        "当前版本：" + vue.toDisplayString($data.currentVersion),
        1
        /* TEXT */
      )
    ]);
  }
  const PagesSettingsSettings = /* @__PURE__ */ _export_sfc(_sfc_main$2, [["render", _sfc_render$1], ["__scopeId", "data-v-7fad0a1c"], ["__file", "E:/2_14/uMettings/pages/settings/settings.vue"]]);
  const _imports_0 = "/uni_modules/rt-uni-update/static/bg_top.png";
  const _imports_1 = "/uni_modules/rt-uni-update/static/app_update_close.png";
  const _sfc_main$1 = {
    data() {
      return {
        version: "1.0.0",
        //当前运行版本(打包时manifest里的版本名称)
        percent: 0,
        //进度条百分比
        updateBtn: true,
        //是否显示立即更新
        cancleBtn: false,
        //是否显示取消按钮
        downloadedSize: 0,
        //当前已下载大小
        packageFileSize: 0,
        //安装包大小
        data: {
          describe: "1. 修复已知问题<br>2. 优化用户体验",
          edition_url: "https://vkceyugu.cdn.bspapp.com/VKCEYUGU-6bef1fe3-e3e3-4909-9f0c-6ed9bd11c93b/aae2360a-6628-4c93-b873-ce1600b9a852.apk",
          //安装包下载地址或者通用应用市场地址
          edition_force: 1,
          //是否强制更新 0代表否 1代表是
          package_type: 1,
          //0是整包升级 1是wgt升级
          edition_name: "1.0.1"
          //后端返回的版本名称
        }
      };
    },
    onHide() {
      this.data.edition_force = 0;
      uni.navigateBack({
        delta: 1
      });
    },
    onLoad({ obj }) {
      this.data = JSON.parse(obj);
      if (this.data.edition_force == 0) {
        this.cancleBtn = true;
      }
      plus.runtime.getProperty(plus.runtime.appid, (inf) => {
        this.version = inf.version;
      });
    },
    onBackPress() {
      if (this.data.edition_force == 1) {
        return true;
      }
    },
    methods: {
      cancel() {
        uni.navigateBack({
          delta: 1
        });
      },
      confirm() {
        if (this.data.package_type == 1) {
          if (this.data.edition_url.includes(".apk")) {
            this.updateBtn = false;
            this.cancleBtn = false;
            this.download();
          } else {
            this.data.edition_force = 0;
            plus.runtime.openURL(this.data.edition_url);
            uni.navigateBack({
              delta: 1
            });
          }
        } else {
          this.updateBtn = false;
          this.cancleBtn = false;
          this.download();
        }
      },
      download() {
        let package_type = this.data.package_type;
        let that = this;
        const downloadTask = uni.downloadFile({
          url: this.data.edition_url,
          success: (res) => {
            if (res.statusCode === 200) {
              plus.runtime.install(
                res.tempFilePath,
                {
                  force: true
                  //true表示强制安装，不进行版本号的校验；false则需要版本号校验，
                },
                function() {
                  if (package_type == 2) {
                    plus.runtime.restart();
                  }
                },
                function(e) {
                  that.data.edition_force = 0;
                  uni.showToast({
                    title: e.message,
                    icon: "none",
                    duration: 2500
                  });
                  setTimeout(() => {
                    uni.navigateBack();
                  }, 2e3);
                }
              );
              if (package_type == 1) {
                this.data.edition_force = 0;
                uni.navigateBack();
              }
            }
          }
        });
        downloadTask.onProgressUpdate((res) => {
          this.percent = res.progress;
          this.downloadedSize = (res.totalBytesWritten / Math.pow(1024, 2)).toFixed(2);
          this.packageFileSize = (res.totalBytesExpectedToWrite / Math.pow(1024, 2)).toFixed(2);
        });
      }
    }
  };
  function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "update-mask flex-center" }, [
      vue.createElementVNode("view", { class: "content botton-radius" }, [
        vue.createElementVNode("view", { class: "content-top" }, [
          vue.createElementVNode("view", { class: "content-top-text" }, [
            vue.createElementVNode(
              "text",
              { class: "" },
              "发现新版本 v" + vue.toDisplayString($data.data.edition_name),
              1
              /* TEXT */
            ),
            vue.createElementVNode(
              "text",
              { class: "version" },
              "当前版本：" + vue.toDisplayString($data.version),
              1
              /* TEXT */
            )
          ]),
          vue.createElementVNode("image", {
            class: "content-top",
            style: { "top": "0" },
            width: "100%",
            height: "100%",
            src: _imports_0
          })
        ]),
        vue.createElementVNode("view", { class: "content-header" }),
        vue.createElementVNode("view", { class: "content-body" }, [
          vue.createElementVNode("view", { class: "title" }, [
            vue.createElementVNode("text", null, "更新内容")
          ]),
          vue.createElementVNode("view", { class: "body" }, [
            vue.createElementVNode("scroll-view", {
              class: "box-des-scroll",
              "scroll-y": "true"
            }, [
              vue.createElementVNode("rich-text", {
                nodes: $data.data.describe
              }, null, 8, ["nodes"])
            ])
          ]),
          vue.createElementVNode("view", { class: "footer flex-center" }, [
            !$data.updateBtn ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "progress-box flex-column"
            }, [
              vue.createElementVNode("progress", {
                class: "progress",
                "border-radius": "35",
                percent: $data.percent,
                activeColor: "#3DA7FF",
                "show-info": "",
                "stroke-width": "10"
              }, null, 8, ["percent"]),
              vue.createElementVNode("view", null, [
                vue.createElementVNode(
                  "text",
                  { class: "fs24" },
                  "正在下载，请稍后 (" + vue.toDisplayString($data.downloadedSize) + "/" + vue.toDisplayString($data.packageFileSize) + "M)",
                  1
                  /* TEXT */
                )
              ])
            ])) : vue.createCommentVNode("v-if", true),
            $data.updateBtn ? (vue.openBlock(), vue.createElementBlock("button", {
              key: 1,
              class: "content-button",
              style: { "border": "none", "color": "#fff" },
              plain: "",
              onClick: _cache[0] || (_cache[0] = (...args) => $options.confirm && $options.confirm(...args))
            }, "立即升级")) : vue.createCommentVNode("v-if", true)
          ])
        ]),
        $data.cancleBtn ? (vue.openBlock(), vue.createElementBlock("image", {
          key: 0,
          class: "close-img",
          src: _imports_1,
          onClick: _cache[1] || (_cache[1] = vue.withModifiers((...args) => $options.cancel && $options.cancel(...args), ["stop"]))
        })) : vue.createCommentVNode("v-if", true)
      ])
    ]);
  }
  const UniModulesRtUniUpdateComponentsRtUniUpdateRtUniUpdate = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["render", _sfc_render], ["__file", "E:/2_14/uMettings/uni_modules/rt-uni-update/components/rt-uni-update/rt-uni-update.vue"]]);
  __definePage("pages/index/index", PagesIndexIndex);
  __definePage("pages/index/meeting-detail", PagesIndexMeetingDetail);
  __definePage("pages/login/login", PagesLoginLogin);
  __definePage("pages/settings/settings", PagesSettingsSettings);
  __definePage("uni_modules/rt-uni-update/components/rt-uni-update/rt-uni-update", UniModulesRtUniUpdateComponentsRtUniUpdateRtUniUpdate);
  function getAppVersion() {
    return new Promise((resolve) => {
      if (typeof plus !== "undefined") {
        try {
          try {
            const storedVersion = uni.getStorageSync("appVersion");
            if (storedVersion && typeof storedVersion === "string" && storedVersion.match(/^\d+\.\d+\.\d+$/)) {
              formatAppLog("log", "at utils/versionUtil.js:19", "从本地存储获取版本信息:", storedVersion);
              let versionCode = 100;
              try {
                delete plus.runtime.manifest;
                const manifest2 = plus.runtime.manifest;
                if (manifest2) {
                  if (manifest2.versionCode) {
                    versionCode = manifest2.versionCode;
                  } else if (manifest2.package && manifest2.package.versionCode) {
                    versionCode = manifest2.package.versionCode;
                  } else if (manifest2.version && manifest2.version.code) {
                    versionCode = manifest2.version.code;
                  }
                }
              } catch (e) {
                formatAppLog("log", "at utils/versionUtil.js:36", "获取版本号失败:", e);
              }
              resolve({
                version: storedVersion,
                versionCode
              });
              return;
            }
          } catch (e) {
            formatAppLog("log", "at utils/versionUtil.js:45", "从本地存储获取版本信息失败:", e);
          }
          try {
            const appInfo = uni.getAppBaseInfo();
            formatAppLog("log", "at utils/versionUtil.js:51", "uni.getAppBaseInfo():", appInfo);
            if (appInfo) {
              if (appInfo.appWgtVersion) {
                const version = appInfo.appWgtVersion;
                let versionCode = 100;
                try {
                  delete plus.runtime.manifest;
                  const manifest2 = plus.runtime.manifest;
                  if (manifest2) {
                    if (manifest2.versionCode) {
                      versionCode = manifest2.versionCode;
                    } else if (manifest2.package && manifest2.package.versionCode) {
                      versionCode = manifest2.package.versionCode;
                    } else if (manifest2.version && manifest2.version.code) {
                      versionCode = manifest2.version.code;
                    }
                  }
                } catch (e) {
                  formatAppLog("log", "at utils/versionUtil.js:72", "获取版本号失败:", e);
                }
                formatAppLog("log", "at utils/versionUtil.js:74", "从uni.getAppBaseInfo()的appWgtVersion获取版本信息:", { version, versionCode });
                resolve({ version, versionCode });
                return;
              } else if (appInfo.appVersion) {
                const version = appInfo.appVersion;
                let versionCode = parseInt(appInfo.appVersionCode) || 100;
                try {
                  delete plus.runtime.manifest;
                  const manifest2 = plus.runtime.manifest;
                  if (manifest2) {
                    if (manifest2.versionCode) {
                      versionCode = manifest2.versionCode;
                    } else if (manifest2.package && manifest2.package.versionCode) {
                      versionCode = manifest2.package.versionCode;
                    } else if (manifest2.version && manifest2.version.code) {
                      versionCode = manifest2.version.code;
                    }
                  }
                } catch (e) {
                  formatAppLog("log", "at utils/versionUtil.js:99", "获取版本号失败:", e);
                }
                if (versionCode > 1e3) {
                  try {
                    delete plus.runtime.manifest;
                    const manifest2 = plus.runtime.manifest;
                    if (manifest2) {
                      let manifestVersion = "1.0.1";
                      if (manifest2.versionName) {
                        manifestVersion = manifest2.versionName;
                      } else if (manifest2.package && manifest2.package.versionName) {
                        manifestVersion = manifest2.package.versionName;
                      } else if (manifest2.version && manifest2.version.name) {
                        manifestVersion = manifest2.version.name;
                      }
                      formatAppLog("log", "at utils/versionUtil.js:117", "检测到可能是基座版本，使用manifest中的版本信息");
                      resolve({
                        version: manifestVersion,
                        versionCode: manifest2.versionCode || 100
                      });
                      return;
                    }
                  } catch (e) {
                    formatAppLog("log", "at utils/versionUtil.js:125", "获取manifest失败:", e);
                  }
                }
                formatAppLog("log", "at utils/versionUtil.js:129", "从uni.getAppBaseInfo()的appVersion获取版本信息:", { version, versionCode });
                resolve({ version, versionCode });
                return;
              }
            }
          } catch (e) {
            formatAppLog("log", "at utils/versionUtil.js:135", "uni.getAppBaseInfo()失败:", e);
          }
          let manifest = null;
          try {
            delete plus.runtime.manifest;
            manifest = plus.runtime.manifest;
            formatAppLog("log", "at utils/versionUtil.js:144", "manifest:", manifest);
            formatAppLog("log", "at utils/versionUtil.js:145", "manifest类型:", typeof manifest);
          } catch (e) {
            formatAppLog("log", "at utils/versionUtil.js:147", "获取manifest失败:", e);
          }
          if (manifest) {
            let version = "1.0.0";
            let versionCode = 100;
            if (manifest.versionName) {
              version = manifest.versionName;
              formatAppLog("log", "at utils/versionUtil.js:159", "从manifest根级别获取versionName:", version);
            } else if (manifest.package && manifest.package.versionName) {
              version = manifest.package.versionName;
              formatAppLog("log", "at utils/versionUtil.js:164", "从manifest.package获取versionName:", version);
            } else if (manifest.version && manifest.version.name) {
              version = manifest.version.name;
              formatAppLog("log", "at utils/versionUtil.js:169", "从manifest.version获取versionName:", version);
            }
            if (manifest.versionCode) {
              versionCode = manifest.versionCode;
              formatAppLog("log", "at utils/versionUtil.js:175", "从manifest根级别获取versionCode:", versionCode);
            } else if (manifest.package && manifest.package.versionCode) {
              versionCode = manifest.package.versionCode;
              formatAppLog("log", "at utils/versionUtil.js:180", "从manifest.package获取versionCode:", versionCode);
            } else if (manifest.version && manifest.version.code) {
              versionCode = manifest.version.code;
              formatAppLog("log", "at utils/versionUtil.js:185", "从manifest.version获取versionCode:", versionCode);
            }
            formatAppLog("log", "at utils/versionUtil.js:188", "从manifest获取版本信息:", { version, versionCode });
            if (version && typeof version === "string" && version.match(/^\d+\.\d+\.\d+$/)) {
              resolve({
                version,
                versionCode
              });
              return;
            } else {
              formatAppLog("log", "at utils/versionUtil.js:198", "从manifest获取的版本信息不合理，尝试其他方法");
            }
          } else {
            formatAppLog("log", "at utils/versionUtil.js:201", "manifest不存在，尝试其他方法");
          }
          try {
            const appid = plus.runtime.appid || "__UNI__E3F4783";
            formatAppLog("log", "at utils/versionUtil.js:208", "尝试使用plus.runtime.getProperty，appid:", appid);
            plus.runtime.getProperty(appid, (widgetInfo) => {
              formatAppLog("log", "at utils/versionUtil.js:211", "plus.runtime.getProperty获取的信息:", widgetInfo);
              if (widgetInfo && widgetInfo.version) {
                const version = widgetInfo.version;
                let versionCode = 100;
                try {
                  delete plus.runtime.manifest;
                  const manifest2 = plus.runtime.manifest;
                  if (manifest2) {
                    if (manifest2.versionCode) {
                      versionCode = manifest2.versionCode;
                    } else if (manifest2.package && manifest2.package.versionCode) {
                      versionCode = manifest2.package.versionCode;
                    } else if (manifest2.version && manifest2.version.code) {
                      versionCode = manifest2.version.code;
                    }
                  }
                } catch (e) {
                  formatAppLog("log", "at utils/versionUtil.js:230", "获取版本号失败:", e);
                }
                formatAppLog("log", "at utils/versionUtil.js:232", "从plus.runtime.getProperty获取版本信息:", { version, versionCode });
                resolve({ version, versionCode });
                return;
              } else {
                formatAppLog("log", "at utils/versionUtil.js:237", "plus.runtime.getProperty获取失败，使用默认值");
                resolve({
                  version: "1.0.1",
                  versionCode: 100
                });
              }
            });
            setTimeout(() => {
              formatAppLog("log", "at utils/versionUtil.js:246", "plus.runtime.getProperty回调超时，使用默认值");
              resolve({
                version: "1.0.1",
                versionCode: 100
              });
            }, 1e3);
            return;
          } catch (e) {
            formatAppLog("log", "at utils/versionUtil.js:254", "plus.runtime.getProperty失败:", e);
          }
          try {
            const version = plus.runtime.version;
            formatAppLog("log", "at utils/versionUtil.js:260", "plus.runtime.version:", version);
            if (version) {
              let versionCode = 100;
              try {
                delete plus.runtime.manifest;
                const manifest2 = plus.runtime.manifest;
                if (manifest2) {
                  if (manifest2.versionCode) {
                    versionCode = manifest2.versionCode;
                  } else if (manifest2.package && manifest2.package.versionCode) {
                    versionCode = manifest2.package.versionCode;
                  } else if (manifest2.version && manifest2.version.code) {
                    versionCode = manifest2.version.code;
                  }
                }
              } catch (e) {
                formatAppLog("log", "at utils/versionUtil.js:278", "获取版本号失败:", e);
              }
              formatAppLog("log", "at utils/versionUtil.js:280", "从plus.runtime.version获取版本信息:", { version, versionCode });
              resolve({ version, versionCode });
              return;
            }
          } catch (e) {
            formatAppLog("log", "at utils/versionUtil.js:285", "plus.runtime.version失败:", e);
          }
          formatAppLog("log", "at utils/versionUtil.js:289", "所有方法获取版本信息失败，使用默认值");
          resolve({
            version: "1.0.1",
            versionCode: 100
          });
        } catch (error) {
          formatAppLog("error", "at utils/versionUtil.js:295", "获取版本信息失败:", error);
          resolve({
            version: "1.0.1",
            versionCode: 100
          });
        }
      } else {
        resolve({
          version: "1.0.1",
          versionCode: 100
        });
      }
    });
  }
  class HotUpdateManager {
    constructor() {
      this.serverUrl = "/portal/device/checkUpdate";
      this.downloadUrl = "http://115.190.255.36:9090/paperless/file/";
    }
    // 格式化版本号为 x.x.x 格式
    formatVersion(version) {
      const parts = version.split(".");
      while (parts.length < 3) {
        parts.push("0");
      }
      return parts.map((part) => Math.min(parseInt(part) || 0, 100)).join(".");
    }
    // 格式化文件大小
    formatFileSize(bytes) {
      if (bytes === 0)
        return "0 B";
      const k = 1024;
      const sizes = ["B", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    }
    // 比较版本号
    compareVersion(version1, version2) {
      const v1 = version1.split(".").map(Number);
      const v2 = version2.split(".").map(Number);
      for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
        const num1 = v1[i] || 0;
        const num2 = v2[i] || 0;
        if (num1 > num2)
          return 1;
        if (num1 < num2)
          return -1;
      }
      return 0;
    }
    // 检查更新
    async checkUpdate() {
      try {
        let appVersion;
        let localVersionCode;
        const storedVersion = uni.getStorageSync("appVersion");
        const storedVersionCode = uni.getStorageSync("appVersionCode");
        if (storedVersion) {
          appVersion = storedVersion;
          localVersionCode = storedVersionCode || 0;
        } else {
          const info = await getAppVersion();
          appVersion = info.version;
          localVersionCode = info.versionCode;
        }
        const formattedVersion = this.formatVersion(appVersion);
        let serverData;
        try {
          const server = await request({
            url: this.serverUrl,
            method: "GET",
            header: {
              currentVersion: formattedVersion,
              frameworkType: "1"
            }
          });
          if (server.data.meta && server.data.meta.code != 1) {
            formatAppLog("warn", "at utils/updateManager.js:81", "服务器返回错误:", server.data.meta.message);
            return null;
          }
          serverData = server.data.data || server.data;
          if (serverData === null || serverData === void 0) {
            formatAppLog("log", "at utils/updateManager.js:90", "已是最新版本");
            return null;
          }
          if (!serverData.version) {
            formatAppLog("warn", "at utils/updateManager.js:95", "服务器返回数据格式不正确，缺少版本信息");
            return null;
          }
          const compareResult = this.compareVersion(serverData.version, appVersion);
          if (compareResult > 0) {
            formatAppLog("log", "at utils/updateManager.js:102", "服务器返回了更新数据，需要更新");
            this.showUpdateDialog(serverData);
            return serverData;
          } else {
            formatAppLog("log", "at utils/updateManager.js:106", "当前已是最新版本，无需更新");
            return null;
          }
        } catch (networkError) {
          formatAppLog("warn", "at utils/updateManager.js:110", "网络请求失败，跳过更新检查:", networkError);
          return null;
        }
      } catch (e) {
        formatAppLog("error", "at utils/updateManager.js:116", "检查更新失败:", e);
        return null;
      }
    }
    // 显示更新弹窗
    showUpdateDialog(server) {
      server.mandatory;
      let isWgt;
      if (server.type == 2) {
        isWgt = true;
      } else {
        isWgt = false;
      }
      let noteContent = "";
      if (Array.isArray(server.note)) {
        noteContent = server.note.map((item, index) => `${index + 1}. ${item}`).join("\n");
      } else {
        noteContent = server.note || "";
      }
      uni.showModal({
        title: "发现新版本 " + (server.version || ""),
        content: "\n" + noteContent + "\n\n" + (isWgt ? "本次更新无需重新安装\n" : "请下载并安装新版本\n") + "\n",
        showCancel: true,
        // 始终显示取消按钮
        confirmText: "立即更新",
        cancelText: "稍后",
        success: (res) => {
          if (res.confirm) {
            if (isWgt) {
              if (server.file && server.file.fileName) {
                const wgtUrl = this.getFileUrl(server.file.fileName);
                this.downloadWgt(wgtUrl, false, server.version, server.versionCode || 100);
              } else {
                formatAppLog("error", "at utils/updateManager.js:164", "服务器返回数据格式不正确，缺少文件信息");
                uni.showToast({ title: "更新失败", icon: "none" });
              }
            } else {
              if (server.file && server.file.fileName) {
                const pkgUrl = this.getFileUrl(server.file.fileName);
                this.downloadPkg(pkgUrl, server.version, server.versionCode || 100);
              } else {
                formatAppLog("error", "at utils/updateManager.js:172", "服务器返回数据格式不正确，缺少文件信息");
                uni.showToast({ title: "更新失败", icon: "none" });
              }
            }
          } else {
            formatAppLog("log", "at utils/updateManager.js:179", "用户选择稍后更新");
          }
        }
      });
    }
    // 根据文件名构建完整的文件URL
    getFileUrl(fileName) {
      return `${this.downloadUrl}${fileName}`;
    }
    // 下载并安装 WGT 包
    downloadWgt(wgtUrl, silent = false, serverVersion = "", serverVersionCode = 100) {
      if (!silent) {
        uni.showLoading({ title: "更新中...", mask: true });
      }
      const downloadTask = uni.downloadFile({
        url: wgtUrl,
        success: (res) => {
          if (res.statusCode == 200) {
            if (silent) {
              uni.setStorageSync("pendingUpdate", res.tempFilePath);
              uni.setStorageSync("pendingUpdateVersion", serverVersion);
              uni.setStorageSync("pendingUpdateVersionCode", serverVersionCode);
              formatAppLog("log", "at utils/updateManager.js:213", "静默更新下载完成，将在下次启动时安装");
            } else {
              this.installWgt(res.tempFilePath, serverVersion, serverVersionCode);
            }
          } else {
            if (!silent) {
              uni.showToast({ title: "下载失败", icon: "none" });
            }
          }
        },
        fail: (err) => {
          formatAppLog("error", "at utils/updateManager.js:227", "下载失败:", err);
          if (!silent) {
            uni.showToast({ title: "网络错误", icon: "none" });
          }
        },
        complete: () => {
          if (!silent) {
            uni.hideLoading();
          }
        }
      });
      downloadTask.onProgressUpdate((res) => {
        formatAppLog("log", "at utils/updateManager.js:242", `下载进度：${res.progress}%`);
      });
    }
    // 安装 WGT 包
    installWgt(filePath, serverVersion = "", serverVersionCode = 100) {
      plus.runtime.install(filePath, {
        force: true
        // 强制安装，不比较版本号
      }, () => {
        if (serverVersion) {
          formatAppLog("log", "at utils/updateManager.js:262", "使用服务器返回的版本信息更新本地存储:", serverVersion);
          uni.setStorageSync("appVersion", serverVersion);
          uni.setStorageSync("appVersionCode", serverVersionCode || 100);
        } else {
          if (typeof plus !== "undefined") {
            try {
              delete plus.runtime.manifest;
              const freshManifest = plus.runtime.manifest;
              formatAppLog("log", "at utils/updateManager.js:275", "安装成功后刷新的manifest:", freshManifest);
              const appid = plus.runtime.appid || "__UNI__E3F4783";
              plus.runtime.getProperty(appid, (widgetInfo) => {
                formatAppLog("log", "at utils/updateManager.js:280", "安装成功后获取的widgetInfo:", widgetInfo);
                if (widgetInfo && widgetInfo.version) {
                  formatAppLog("log", "at utils/updateManager.js:282", "最新版本信息:", widgetInfo.version);
                  uni.setStorageSync("appVersion", widgetInfo.version);
                  if (widgetInfo.versionCode) {
                    uni.setStorageSync("appVersionCode", widgetInfo.versionCode);
                  }
                }
              });
              try {
                const appInfo = uni.getAppBaseInfo();
                formatAppLog("log", "at utils/updateManager.js:295", "安装成功后获取的appInfo:", appInfo);
                if (appInfo && appInfo.appWgtVersion) {
                  formatAppLog("log", "at utils/updateManager.js:297", "最新appWgtVersion:", appInfo.appWgtVersion);
                  uni.setStorageSync("appVersion", appInfo.appWgtVersion);
                  if (appInfo.appVersionCode) {
                    uni.setStorageSync("appVersionCode", parseInt(appInfo.appVersionCode));
                  }
                }
              } catch (e) {
                formatAppLog("log", "at utils/updateManager.js:306", "获取appBaseInfo失败:", e);
              }
            } catch (e) {
              formatAppLog("log", "at utils/updateManager.js:310", "刷新版本信息失败:", e);
            }
          }
        }
        uni.showModal({
          title: "更新完成",
          content: "应用已成功更新\n\n新功能已就绪\n\n是否立即重启应用？",
          confirmText: "立即重启",
          cancelText: "稍后",
          success: (res) => {
            if (res.confirm) {
              plus.runtime.restart();
            }
          }
        });
      }, (e) => {
        formatAppLog("error", "at utils/updateManager.js:337", "安装失败:", e);
        uni.showToast({ title: "安装失败，请重试", icon: "none" });
      });
    }
    // 整包更新（APK/IPA）
    async downloadPkg(pkgUrl, serverVersion = "", serverVersionCode = 100) {
      if (plus.os.name === "Android") {
        try {
          const networkType = await uni.getNetworkType();
          if (networkType.networkType === "none") {
            uni.showToast({ title: "网络未连接，请检查网络设置", icon: "none" });
            return;
          }
        } catch (error) {
          formatAppLog("error", "at utils/updateManager.js:362", "获取网络状态失败:", error);
        }
        let progressDialog = null;
        let downloadTask = null;
        uni.getSystemInfoSync();
        if (typeof plus !== "undefined") {
          progressDialog = plus.nativeUI.showWaiting("正在下载安装包...", {
            back: "none",
            width: "40%",
            height: "140px",
            style: "black",
            color: "#ffffff",
            textalign: "center",
            padding: "15px",
            margin: "0px",
            opacity: 0.95,
            round: "10px"
          });
        } else {
          uni.showLoading({
            title: "正在下载安装包...",
            mask: true
          });
        }
        downloadTask = uni.downloadFile({
          url: pkgUrl,
          success: (res) => {
            if (res.statusCode == 200) {
              if (progressDialog) {
                progressDialog.close();
              } else {
                uni.hideLoading();
              }
              if (typeof document !== "undefined") {
                const dialog = document.getElementById("updateDialog");
                if (dialog && dialog.parentNode) {
                  dialog.parentNode.removeChild(dialog);
                }
              }
              uni.showToast({ title: "开始安装...", icon: "none" });
              plus.runtime.install(res.tempFilePath, {
                force: true
                // 强制安装，不比较版本号
              }, () => {
                if (serverVersion) {
                  formatAppLog("log", "at utils/updateManager.js:424", "APK安装成功，更新本地存储的版本信息:", serverVersion);
                  uni.setStorageSync("appVersion", serverVersion);
                  uni.setStorageSync("appVersionCode", serverVersionCode || 100);
                }
                uni.showModal({
                  title: "更新完成",
                  content: "应用已成功更新\n\n新功能已就绪\n\n是否立即重启应用？",
                  confirmText: "立即重启",
                  cancelText: "稍后",
                  success: (res2) => {
                    if (res2.confirm) {
                      plus.runtime.restart();
                    }
                  }
                });
              }, (e) => {
                formatAppLog("error", "at utils/updateManager.js:442", "安装失败:", e);
                uni.hideToast();
                uni.showToast({ title: "安装失败，请重试", icon: "none" });
              });
            } else {
              if (progressDialog) {
                progressDialog.close();
              } else {
                uni.hideLoading();
              }
              if (typeof document !== "undefined") {
                const dialog = document.getElementById("updateDialog");
                if (dialog && dialog.parentNode) {
                  dialog.parentNode.removeChild(dialog);
                }
              }
              uni.showToast({ title: `下载失败：HTTP ${res.statusCode}`, icon: "none" });
            }
          },
          fail: (err) => {
            formatAppLog("error", "at utils/updateManager.js:465", "下载失败:", err);
            if (progressDialog) {
              progressDialog.close();
            } else {
              uni.hideLoading();
            }
            if (typeof document !== "undefined") {
              const dialog = document.getElementById("updateDialog");
              if (dialog && dialog.parentNode) {
                dialog.parentNode.removeChild(dialog);
              }
            }
            let errorMessage = "网络错误";
            if (err.statusCode) {
              errorMessage = `下载失败：HTTP ${err.statusCode}`;
            } else if (err.errType === "timeout") {
              errorMessage = "下载超时，请检查网络";
            } else if (err.errMsg) {
              errorMessage = `下载失败：${err.errMsg}`;
            }
            uni.showToast({ title: errorMessage, icon: "none" });
          },
          complete: () => {
            if (progressDialog) {
              progressDialog.close();
            } else {
              uni.hideLoading();
            }
            if (typeof document !== "undefined") {
              const dialog = document.getElementById("updateDialog");
              if (dialog && dialog.parentNode) {
                dialog.parentNode.removeChild(dialog);
              }
            }
          }
        });
        let lastUpdateTime = 0;
        let lastProgress = -1;
        let lastTotalBytesWritten = 0;
        const updateInterval = 500;
        downloadTask.onProgressUpdate((res) => {
          formatAppLog("log", "at utils/updateManager.js:513", `下载进度：${res.progress}%`);
          const now = Date.now();
          if (now - lastUpdateTime > updateInterval && res.progress !== lastProgress) {
            const bytesWritten = res.totalBytesWritten;
            const timeElapsed = (now - lastUpdateTime) / 1e3;
            const bytesPerSecond = (bytesWritten - lastTotalBytesWritten) / timeElapsed;
            const speed = this.formatFileSize(bytesPerSecond) + "/s";
            const totalSize = this.formatFileSize(res.totalBytesExpectedToWrite);
            const downloadedSize = this.formatFileSize(bytesWritten);
            const progressInfo = `${res.progress}%
${downloadedSize}/${totalSize}
${speed}`;
            if (progressDialog) {
              progressDialog.setTitle(`正在下载安装包...
${progressInfo}`);
            }
            if (typeof document !== "undefined") {
              const progressBar = document.getElementById("progressBar");
              const progressInfoEl = document.getElementById("progressInfo");
              if (progressBar) {
                progressBar.style.width = res.progress + "%";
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
        uni.showToast({ title: "跳转到 App Store...", icon: "none" });
        plus.runtime.openURL(pkgUrl);
      }
    }
    // 后台静默更新（可选）
    async silentUpdate() {
      try {
        let appVersion;
        const storedVersion = uni.getStorageSync("appVersion");
        if (storedVersion) {
          appVersion = storedVersion;
        } else {
          const info = await getAppVersion();
          appVersion = info.version;
        }
        const formattedVersion = this.formatVersion(appVersion);
        const server = await request1({
          url: this.serverUrl,
          method: "GET",
          header: {
            currentVersion: formattedVersion,
            frameworkType: "1"
          }
        });
        if (server.data.meta && server.data.meta.code !== 1) {
          formatAppLog("warn", "at utils/updateManager.js:586", "服务器返回错误:", server.data.meta.message);
          return null;
        }
        const serverData = server.data.data || server.data;
        if (serverData === null || serverData === void 0) {
          formatAppLog("log", "at utils/updateManager.js:595", "已是最新版本");
          return null;
        }
        if (!serverData.version) {
          formatAppLog("error", "at utils/updateManager.js:600", "服务器返回数据格式不正确，缺少版本信息");
          return null;
        }
        if (serverData.type == 2 && serverData.file && serverData.file.fileName) {
          const networkType = uni.getNetworkType();
          if (networkType === "wifi") {
            const wgtUrl = this.getFileUrl(serverData.file.fileName);
            this.downloadWgt(wgtUrl, true, serverData.version, serverData.versionCode || 100);
          }
        }
        return serverData;
      } catch (e) {
        formatAppLog("error", "at utils/updateManager.js:615", "静默更新失败:", e);
        return null;
      }
    }
    // 应用启动时检查待安装更新
    checkPendingUpdate() {
      const pending = uni.getStorageSync("pendingUpdate");
      const pendingVersion = uni.getStorageSync("pendingUpdateVersion");
      const pendingVersionCode = uni.getStorageSync("pendingUpdateVersionCode");
      if (pending) {
        this.installWgt(pending, pendingVersion, pendingVersionCode || 100);
        uni.removeStorageSync("pendingUpdate");
        uni.removeStorageSync("pendingUpdateVersion");
        uni.removeStorageSync("pendingUpdateVersionCode");
      }
    }
  }
  const _sfc_main = {
    onLaunch: function() {
      formatAppLog("log", "at App.vue:10", "App Launch");
      this.getDeviceId();
      this.getVersionInfo();
      this.startPathRequest();
      setTimeout(() => {
        const updater2 = new HotUpdateManager();
        updater2.checkUpdate();
      }, 2e3);
    },
    onShow: function() {
      formatAppLog("log", "at App.vue:40", "App Show");
    },
    onHide: function() {
      formatAppLog("log", "at App.vue:43", "App Hide");
    },
    methods: {
      // 获取版本信息
      getVersionInfo() {
        getAppVersion().then((info) => {
          formatAppLog("log", "at App.vue:49", "版本名称:", info.version);
          formatAppLog("log", "at App.vue:50", "版本号:", info.versionCode);
        });
      },
      getDeviceId() {
        if (typeof plus !== "undefined") {
          this.getAndroidIdDirectly();
        } else {
          const randomDeviceId = "random_" + this.generateUUID();
          uni.setStorageSync("deviceId", randomDeviceId);
          formatAppLog("log", "at App.vue:69", "非5+App环境，使用随机设备ID:", randomDeviceId);
        }
      },
      getAndroidIdDirectly() {
        try {
          const Context = plus.android.importClass("android.content.Context");
          const main = plus.android.runtimeMainActivity();
          const t = main.getApplicationContext();
          const e = plus.android.invoke(
            "android.provider.Settings$Secure",
            // Settings.Secure类
            "getString",
            // getString方法
            t.getContentResolver(),
            // ContentResolver
            "android_id"
            // 参数：明确指定获取 android_id
          );
          if (e) {
            formatAppLog("log", "at App.vue:86", "使用直接调用获取的Android ID:", e);
            if (typeof plus.storage !== "undefined") {
              plus.storage.setItem("deviceId", e);
            }
            uni.setStorageSync("deviceId", e);
            formatAppLog("log", "at App.vue:92", "设备ID已保存:", e);
            return;
          }
        } catch (error) {
          formatAppLog("log", "at App.vue:96", "直接获取Android ID失败:", error);
        }
        this.getDeviceInfoWithPriority();
      },
      getDeviceInfoWithPriority() {
        plus.device.getInfo({
          success: (info) => {
            formatAppLog("log", "at App.vue:105", "设备信息:", info);
            let deviceId = "unknown";
            if (info.androidId || info.androidid) {
              deviceId = info.androidId || info.androidid;
              formatAppLog("log", "at App.vue:112", "使用AndroidId作为设备ID:", deviceId);
            } else if (info.identifierForVendor) {
              deviceId = info.identifierForVendor;
              formatAppLog("log", "at App.vue:117", "使用identifierForVendor作为设备ID:", deviceId);
            } else if (typeof plus.device.getOAID === "function") {
              this.getOAIDAsFallback();
              return;
            } else if (info.uuid) {
              deviceId = info.uuid;
              formatAppLog("log", "at App.vue:127", "使用UUID作为设备ID:", deviceId);
            } else if (info.imei) {
              deviceId = info.imei;
              formatAppLog("log", "at App.vue:132", "使用IMEI作为设备ID:", deviceId);
            } else if (info.imsi) {
              deviceId = info.imsi;
              formatAppLog("log", "at App.vue:137", "使用IMSI作为设备ID:", deviceId);
            }
            if (deviceId === "unknown" && (info.vendor || info.brand) && info.model) {
              const hardwareInfo = `${info.vendor || info.brand}_${info.model}_${info.screen.width}_${info.screen.height}_${info.os.version}_${info.os.apiVersion}`;
              deviceId = this.generateHash(hardwareInfo);
              formatAppLog("log", "at App.vue:146", "使用硬件信息生成设备ID:", deviceId);
            }
            if (typeof plus.storage !== "undefined") {
              plus.storage.setItem("deviceId", deviceId);
            }
            uni.setStorageSync("deviceId", deviceId);
            formatAppLog("log", "at App.vue:154", "设备ID已保存:", deviceId);
          },
          fail: (e) => {
            formatAppLog("log", "at App.vue:157", "获取设备信息失败:", e);
            if (typeof plus.device.getOAID === "function") {
              this.getOAIDAsFallback();
            } else {
              this.generateHardwareBasedId();
            }
          }
        });
      },
      getOAIDAsFallback() {
        plus.device.getOAID({
          success: (oaid) => {
            if (oaid && oaid !== "unknown" && oaid !== "") {
              formatAppLog("log", "at App.vue:174", "使用OAID作为设备ID:", oaid);
              if (typeof plus.storage !== "undefined") {
                plus.storage.setItem("deviceId", oaid);
              }
              uni.setStorageSync("deviceId", oaid);
              formatAppLog("log", "at App.vue:180", "设备ID已保存:", oaid);
              return;
            }
            this.generateHardwareBasedId();
          },
          fail: (e) => {
            formatAppLog("log", "at App.vue:187", "获取OAID失败:", e);
            this.generateHardwareBasedId();
          }
        });
      },
      getDeviceInfoFallback() {
        plus.device.getInfo({
          success: (info) => {
            formatAppLog("log", "at App.vue:197", "设备信息:", info);
            let deviceId = "unknown";
            if (info.androidId || info.androidid) {
              deviceId = info.androidId || info.androidid;
              formatAppLog("log", "at App.vue:204", "使用AndroidId作为设备ID:", deviceId);
            } else if (info.uuid) {
              deviceId = info.uuid;
              formatAppLog("log", "at App.vue:209", "使用UUID作为设备ID:", deviceId);
            } else if (info.imei) {
              deviceId = info.imei;
              formatAppLog("log", "at App.vue:214", "使用IMEI作为设备ID:", deviceId);
            } else if (info.imsi) {
              deviceId = info.imsi;
              formatAppLog("log", "at App.vue:219", "使用IMSI作为设备ID:", deviceId);
            }
            if (deviceId === "unknown" && (info.vendor || info.brand) && info.model) {
              const hardwareInfo = `${info.vendor || info.brand}_${info.model}_${info.screen.width}_${info.screen.height}_${info.os.version}_${info.os.apiVersion}`;
              deviceId = this.generateHash(hardwareInfo);
              formatAppLog("log", "at App.vue:228", "使用硬件信息生成设备ID:", deviceId);
            }
            if (typeof plus.storage !== "undefined") {
              plus.storage.setItem("deviceId", deviceId);
            }
            uni.setStorageSync("deviceId", deviceId);
            formatAppLog("log", "at App.vue:236", "设备ID已保存:", deviceId);
          },
          fail: (e) => {
            formatAppLog("log", "at App.vue:239", "获取设备信息失败:", e);
            this.generateHardwareBasedId();
          }
        });
      },
      generateHardwareBasedId() {
        let deviceId = "unknown";
        try {
          const brand = plus.device.brand || "unknown";
          const model = plus.device.model || "unknown";
          const osVersion = plus.os.version || "unknown";
          const osName = plus.os.name || "unknown";
          const hardwareInfo = `${brand}_${model}_${osName}_${osVersion}`;
          deviceId = this.generateHash(hardwareInfo);
          formatAppLog("log", "at App.vue:258", "使用基本硬件信息生成设备ID:", deviceId);
        } catch (e) {
          formatAppLog("log", "at App.vue:260", "获取基本设备信息失败:", e);
          deviceId = "random_" + this.generateUUID();
          formatAppLog("log", "at App.vue:263", "使用随机设备ID:", deviceId);
        }
        if (typeof plus.storage !== "undefined") {
          plus.storage.setItem("deviceId", deviceId);
        }
        uni.setStorageSync("deviceId", deviceId);
        formatAppLog("log", "at App.vue:271", "设备ID已保存:", deviceId);
      },
      generateHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
          const char = str.charCodeAt(i);
          hash = (hash << 5) - hash + char;
          hash = hash & hash;
        }
        return "hash_" + Math.abs(hash).toString(16);
      },
      generateUUID() {
        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0;
          const v = c === "x" ? r : r & 3 | 8;
          return v.toString(16);
        });
      },
      // 启动定时请求路径
      startPathRequest() {
        this.requestPath();
        this.pathRequestInterval = setInterval(() => {
          this.requestPath();
        }, 2e4);
        formatAppLog("log", "at App.vue:301", "定时请求路径已启动，每20秒执行一次");
      },
      // 请求路径
      requestPath() {
        const deviceId = uni.getStorageSync("deviceId");
        if (!deviceId) {
          formatAppLog("log", "at App.vue:309", "设备ID不存在，无法请求路径");
          return;
        }
        const headers = {
          "Device-Id": deviceId
          // 'Authorization': 'Bearer 0f061a2d-3603-435a-9360-dce2e5a4afb7' // 使用默认的Authorization
        };
        request("/portal/device/heartbeat", {
          header: headers
        }).then((res) => {
          formatAppLog("log", "at App.vue:324", "路径请求成功:", res);
        }).catch((err) => {
          formatAppLog("error", "at App.vue:328", "路径请求失败:", err);
        });
      },
      // 检查是否需要更新
      checkForUpdates() {
        getAppVersion().then((info) => {
          formatAppLog("log", "at App.vue:335", "当前版本:", info.version);
          const headers = {
            currentVersion: info.version,
            frameworkType: "1",
            "Device-Id": this.deviceId
            // 'Authorization': 'Bearer 0f061a2d-3603-435a-9360-dce2e5a4afb7' // 使用默认的Authorization
          };
          request("/portal/device/checkUpdate", {
            method: "GET",
            header: headers,
            success: (res) => {
              formatAppLog("log", "at App.vue:347", "更新检查成功:", res);
              if (res.data) {
                uni.showModal({
                  title: "发现新版本",
                  content: `版本 ${res.data.version}

更新内容:
${res.data.note}`,
                  confirmText: "立即更新",
                  cancelText: res.data.mandatory === 1 ? "" : "暂不更新",
                  showCancel: res.data.mandatory !== 1,
                  success: (modalRes) => {
                    if (modalRes.confirm) {
                      if (res.data.file && res.data.file.fileName) {
                        const downloadUrl = `/api/file/download/${res.data.file.fileName}`;
                        formatAppLog("log", "at App.vue:364", "开始下载更新:", downloadUrl);
                        if (res.data.type === 1) {
                          uni.downloadFile({
                            url: downloadUrl,
                            success: (downloadRes) => {
                              if (downloadRes.statusCode === 200) {
                                uni.showToast({ title: "下载完成，准备安装", duration: 1e3 });
                              }
                            },
                            fail: (err) => {
                              formatAppLog("error", "at App.vue:377", "下载失败:", err);
                            }
                          });
                        } else if (res.data.type === 2) {
                          uni.downloadFile({
                            url: downloadUrl,
                            success: (downloadRes) => {
                              if (downloadRes.statusCode === 200) {
                                uni.updateComponents({
                                  appid: plus.runtime.appid,
                                  path: downloadRes.tempFilePath,
                                  success: () => {
                                    uni.showToast({ title: "更新成功，重启应用", duration: 1e3 });
                                    setTimeout(() => {
                                      plus.runtime.restart();
                                    }, 1e3);
                                  },
                                  fail: (err) => {
                                    formatAppLog("error", "at App.vue:397", "安装WGT失败:", err);
                                  }
                                });
                              }
                            },
                            fail: (err) => {
                              formatAppLog("error", "at App.vue:403", "下载失败:", err);
                            }
                          });
                        }
                      }
                    }
                  }
                });
              } else {
                formatAppLog("log", "at App.vue:412", "当前已是最新版本");
              }
            },
            fail: (err) => {
              formatAppLog("error", "at App.vue:416", "更新检查失败:", err);
            }
          });
        });
      }
    }
  };
  const App = /* @__PURE__ */ _export_sfc(_sfc_main, [["__file", "E:/2_14/uMettings/App.vue"]]);
  function createApp() {
    const app = vue.createVueApp(App);
    return {
      app
    };
  }
  if (typeof uni !== "undefined") {
    uni.getAppVersion = getAppVersion;
  } else if (typeof global !== "undefined") {
    global.getAppVersion = getAppVersion;
  } else if (typeof window !== "undefined") {
    window.getAppVersion = getAppVersion;
  }
  const updater = new HotUpdateManager();
  if (typeof uni !== "undefined") {
    uni.$updater = updater;
  } else if (typeof global !== "undefined") {
    global.$updater = updater;
  } else if (typeof window !== "undefined") {
    window.$updater = updater;
  }
  const { app: __app__, Vuex: __Vuex__, Pinia: __Pinia__ } = createApp();
  uni.Vuex = __Vuex__;
  uni.Pinia = __Pinia__;
  __app__.provide("__globalStyles", __uniConfig.styles);
  __app__._component.mpType = "app";
  __app__._component.render = () => {
  };
  __app__.mount("#app");
})(Vue);
