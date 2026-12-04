// 异步控制器包装器：捕获 Promise 异常并转交统一错误处理中间件
// （Express 4 不会自动捕获 async 函数抛出的错误）
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
