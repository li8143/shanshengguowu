const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 获取商品列表云函数（单商家版本）
 * 支持分页、分类筛选、关键词搜索
 */
exports.main = async (event, context) => {
  console.log('getProducts云函数被调用，参数:', event)
  
  const { 
    page = 1, 
    limit = 10, 
    category, 
    keyword, 
    status = 'active',
    sortBy = 'createTime',
    sortOrder = 'desc'
  } = event
  
  try {
    // 构建查询条件
    let query = {}
    
    if (status) {
      query.status = status
      console.log('添加status查询条件:', status)
    }
    
    if (category && category !== 'all') {
      query.category = category
      console.log('添加category查询条件:', category)
    }
    
    // 关键词搜索（商品名称）
    if (keyword) {
      query.name = new RegExp(keyword, 'i')
      console.log('添加keyword查询条件:', keyword)
    }
    
    console.log('最终查询条件:', query)
    
    // 分页查询
    const skip = (page - 1) * limit
    console.log('分页参数 - skip:', skip, 'limit:', limit)
    
    let queryBuilder = db.collection('products')
      .where(query)
      .skip(skip)
      .limit(limit)
    
    // 排序
    if (sortBy && sortOrder) {
      queryBuilder = queryBuilder.orderBy(sortBy, sortOrder)
      console.log('排序参数 - sortBy:', sortBy, 'sortOrder:', sortOrder)
    }
    
    console.log('开始执行数据库查询...')
    const result = await queryBuilder.get()
    console.log('查询结果 - 数据条数:', result.data.length)
    console.log('查询结果 - 前3条数据:', result.data.slice(0, 3))
    
    // 获取总数
    console.log('开始获取总数...')
    const countResult = await db.collection('products')
      .where(query)
      .count()
    console.log('总数查询结果:', countResult.total)
    
    const responseData = {
      success: true,
      data: {
        products: result.data,
        total: countResult.total,
        page,
        limit,
        totalPages: Math.ceil(countResult.total / limit)
      }
    }
    
    console.log('云函数返回数据:', responseData)
    return responseData
  } catch (error) {
    console.error('获取商品列表失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}