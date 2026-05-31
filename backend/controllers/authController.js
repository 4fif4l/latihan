const jwt = require('jsonwebtoken');
const { User, TeacherData } = require('../models');

exports.register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { username, email } });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username or email already exists' 
      });
    }

    // Only admin can create admin or kepala_sekolah accounts
    if ((role === 'admin' || role === 'kepala_sekolah') && req.user?.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only admin can create admin or kepala_sekolah accounts' 
      });
    }

    const user = await User.create({
      username,
      email,
      password,
      role: role || 'guru'
    });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed',
      error: error.message 
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ 
      where: { username },
      include: [{ model: TeacherData, as: 'teacherData' }]
    });

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    if (!user.isActive) {
      return res.status(401).json({ 
        success: false, 
        message: 'Account is deactivated' 
      });
    }

    const isValidPassword = await user.validatePassword(password);

    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed',
      error: error.message 
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { username, email } = req.body;

    const user = await User.findOne({ where: { username, email } });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found with provided username and email' 
      });
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { id: user.id, type: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // In production, send email here
    // For now, return the token (in real app, send via email)
    res.json({
      success: true,
      message: 'Password reset token generated',
      data: {
        resetToken,
        note: 'In production, this would be sent via email'
      }
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process password reset',
      error: error.message 
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type !== 'password_reset') {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid token type' 
      });
    }

    const user = await User.findByPk(decoded.id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successful'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to reset password',
      error: error.message 
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      include: [{ model: TeacherData, as: 'teacherData' }],
      attributes: { exclude: ['password'] }
    });

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get profile',
      error: error.message 
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { fullName, subject, phoneNumber, education, gender, address, teacherStatus } = req.body;

    const user = await User.findByPk(req.user.id);
    
    if (req.body.email && req.body.email !== user.email) {
      const existingEmail = await User.findOne({ where: { email: req.body.email } });
      if (existingEmail && existingEmail.id !== user.id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email already in use' 
        });
      }
      user.email = req.body.email;
    }

    await user.save();

    // Update teacher data if exists
    if (user.role === 'guru') {
      let teacherData = await TeacherData.findOne({ where: { userId: user.id } });
      
      if (teacherData) {
        await teacherData.update({
          fullName: fullName || teacherData.fullName,
          subject: subject || teacherData.subject,
          phoneNumber: phoneNumber || teacherData.phoneNumber,
          education: education || teacherData.education,
          gender: gender || teacherData.gender,
          address: address || teacherData.address,
          teacherStatus: teacherStatus || teacherData.teacherStatus
        });
      } else {
        teacherData = await TeacherData.create({
          userId: user.id,
          fullName,
          subject,
          phoneNumber,
          education,
          gender,
          address,
          teacherStatus
        });
      }
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message 
    });
  }
};
