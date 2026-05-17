const jwt = require('jsonwebtoken');

const signToken = ({ email }, secret, expiresIn = '7d') => {
  return jwt.sign({ email }, secret, { expiresIn });
};

const verifyToken = (token, secret) => {
  return jwt.verify(token, secret);
};

module.exports = {
  signToken,
  verifyToken,
};

