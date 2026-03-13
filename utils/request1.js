
const baseUrl = 'http://115.190.255.36:9090/paperless/portal/device';
// const baseUrl = 'http://192.168.1.252:9098/paperless/portal/meetingInfo';

const request = (url, options = {}) => {
  let completeUrl;
  let requestOptions = options;
  
  // 处理两种调用方式：1. (url, options) 2. (options)
  if (typeof url === 'object') {
    requestOptions = url;
    completeUrl = requestOptions.url;
  } else {
    completeUrl = url;
  }
  
  if (typeof completeUrl !== 'string') {
    throw new Error('URL must be a string');
  }
  
  completeUrl = completeUrl.startsWith('http') ? completeUrl : baseUrl + completeUrl;
  console.log('请求URL:', completeUrl);
  console.log('请求参数:', requestOptions);
  
  return new Promise((resolve, reject) => {
    uni.request({
      url: completeUrl,
      method: requestOptions.method || 'GET',
      data: requestOptions.data || {},
      header: {
        'Content-Type': 'application/json',
        ...requestOptions.header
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
        requestOptions.complete && requestOptions.complete(res);
      }
    });
  });
};

export default request;