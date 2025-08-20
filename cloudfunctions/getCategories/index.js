// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const categoriesCollection = db.collection('categories')

/**
 * 分类管理云函数
 * 支持操作：list(获取), add(添加), update(更新), delete(删除), init(初始化)
 */
exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'list':
        return await getCategories()
      case 'add':
        return await addCategory(data)
      case 'update':
        return await updateCategory(data)
      case 'delete':
        return await deleteCategory(data)
      case 'init':
        return await initDefaultCategories()
      default:
        return {
          success: false,
          message: '不支持的操作类型'
        }
    }
  } catch (error) {
    console.error('分类管理操作失败:', error)
    return {
      success: false,
      message: '操作失败',
      error: error.message
    }
  }
}

/**
 * 获取所有分类
 */
async function getCategories() {
  try {
    const result = await categoriesCollection
      .orderBy('sort', 'asc')
      .orderBy('createTime', 'desc')
      .get()
    
    return {
      success: true,
      data: result.data,
      message: '获取分类成功'
    }
  } catch (error) {
    throw new Error('获取分类失败: ' + error.message)
  }
}

/**
 * 添加分类
 */
async function addCategory(categoryData) {
  // 验证必填字段
  if (!categoryData.name) {
    return {
      success: false,
      message: '分类名称不能为空'
    }
  }
  
  // 检查分类名称是否已存在
  const existResult = await categoriesCollection
    .where({ name: categoryData.name })
    .get()
  
  if (existResult.data.length > 0) {
    return {
      success: false,
      message: '分类名称已存在'
    }
  }
  
  try {
    const result = await categoriesCollection.add({
      data: {
        name: categoryData.name,
        icon: categoryData.icon || '📦',
        sort: categoryData.sort || 0,
        status: categoryData.status || 'active',
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    })
    
    return {
      success: true,
      data: { _id: result._id },
      message: '添加分类成功'
    }
  } catch (error) {
    throw new Error('添加分类失败: ' + error.message)
  }
}

/**
 * 更新分类
 */
async function updateCategory(categoryData) {
  if (!categoryData._id) {
    return {
      success: false,
      message: '分类ID不能为空'
    }
  }
  
  if (!categoryData.name) {
    return {
      success: false,
      message: '分类名称不能为空'
    }
  }
  
  // 检查分类名称是否已被其他分类使用
  const existResult = await categoriesCollection
    .where({
      name: categoryData.name,
      _id: db.command.neq(categoryData._id)
    })
    .get()
  
  if (existResult.data.length > 0) {
    return {
      success: false,
      message: '分类名称已存在'
    }
  }
  
  try {
    const updateData = {
      name: categoryData.name,
      updateTime: db.serverDate()
    }
    
    if (categoryData.icon !== undefined) updateData.icon = categoryData.icon
    if (categoryData.sort !== undefined) updateData.sort = categoryData.sort
    if (categoryData.status !== undefined) updateData.status = categoryData.status
    
    const result = await categoriesCollection
      .doc(categoryData._id)
      .update({
        data: updateData
      })
    
    return {
      success: true,
      data: result,
      message: '更新分类成功'
    }
  } catch (error) {
    throw new Error('更新分类失败: ' + error.message)
  }
}

/**
 * 删除分类
 */
async function deleteCategory(categoryData) {
  if (!categoryData._id) {
    return {
      success: false,
      message: '分类ID不能为空'
    }
  }
  
  try {
    // 检查是否有商品使用此分类
    const productsCollection = db.collection('products')
    const productsResult = await productsCollection
      .where({ category: categoryData._id })
      .count()
    
    if (productsResult.total > 0) {
      return {
        success: false,
        message: `该分类下还有 ${productsResult.total} 个商品，无法删除`
      }
    }
    
    const result = await categoriesCollection
      .doc(categoryData._id)
      .remove()
    
    return {
      success: true,
      data: result,
      message: '删除分类成功'
    }
  } catch (error) {
    throw new Error('删除分类失败: ' + error.message)
  }
}

/**
 * 初始化默认分类
 */
async function initDefaultCategories() {
  const defaultCategories = [
    { name: '水果', icon: '🍎', sort: 1 },
    { name: '蔬菜', icon: '🥬', sort: 2 },
    { name: '肉类', icon: '🥩', sort: 3 },
    { name: '海鲜', icon: '🦐', sort: 4 },
    { name: '乳制品', icon: '🥛', sort: 5 },
    { name: '粮油', icon: '🌾', sort: 6 }
  ]
  
  try {
    // 检查是否已有分类数据
    const existResult = await categoriesCollection.count()
    if (existResult.total > 0) {
      return {
        success: true,
        message: '分类数据已存在，无需初始化'
      }
    }
    
    // 批量添加默认分类
    const addPromises = defaultCategories.map(category => 
      categoriesCollection.add({
        data: {
          ...category,
          status: 'active',
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        }
      })
    )
    
    await Promise.all(addPromises)
    
    return {
      success: true,
      message: '默认分类初始化成功'
    }
  } catch (error) {
    throw new Error('初始化默认分类失败: ' + error.message)
  }
}