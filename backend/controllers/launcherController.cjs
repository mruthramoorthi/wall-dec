const launcherModel = require('../models/launcherModel.cjs');

exports.logVisit = async (req, res, next) => {
  try {
    const { screen_key, route_path, screen_name, category, user_uid, user_name } = req.body || {};
    
    if (!screen_key || !route_path || !screen_name) {
      return res.status(400).json({
        success: false,
        error: { message: 'screen_key, route_path, and screen_name are required.' }
      });
    }

    const result = await launcherModel.logVisit({
      userUid: user_uid || req.user?.uid || null,
      userName: user_name || req.user?.username || null,
      screenKey: screen_key,
      routePath: route_path,
      screenName: screen_name,
      category: category || null
    });

    res.status(201).json({
      success: true,
      message: 'Screen visit recorded successfully.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const userUid = req.query.user_uid || req.user?.uid || null;
    const stats = await launcherModel.getLauncherStats(userUid);
    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    next(err);
  }
};

exports.clearHistory = async (req, res, next) => {
  try {
    const userUid = req.body?.user_uid || req.query?.user_uid || req.user?.uid || null;
    const result = await launcherModel.clearUserHistory(userUid);
    res.json({
      success: true,
      message: 'Screen visit history cleared.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};
