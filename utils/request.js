const baseUrl = 'http://115.190.255.36:9090/paperless';
// const baseUrl = 'http://192.168.1.252:9098/paperless/portal/meetingInfo';

const request = (url, options = {}) => {
  // 检查 url 是否为字符串
  if (typeof url !== 'string') {
    console.error('请求URL必须是字符串:', url);
    return Promise.reject(new Error('请求URL必须是字符串'));
  }
  const completeUrl = url.startsWith('http') ? url : baseUrl + url;
  console.log('请求URL:', completeUrl);
  console.log('请求参数:', options);
  
  return new Promise((resolve, reject) => {
    uni.request({
      url: completeUrl,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...options.header
      },
      success: (res) => {
        console.log('请求成功:', res);
        if (res.statusCode === 200) {
          resolve(res.data);
        } else {
          reject(res);
        }
      },
      fail: (err) => {
        console.log('请求失败:', err);
        reject(err);
      },
      complete: (res) => {
        console.log('请求完成:', res);
        options.complete && options.complete(res);
      }
    });
  });
};

export default request;