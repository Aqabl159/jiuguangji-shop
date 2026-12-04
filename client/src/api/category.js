import request from './request.js';

// 分类与字典公开接口（前后台共用）
export function fetchCategories() {
  return request.get('/categories');
}

export function fetchConditionGrades() {
  return request.get('/condition-grades');
}
