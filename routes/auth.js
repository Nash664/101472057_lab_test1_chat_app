const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

router.post("/signup", async (req, res) => {
  const { username, firstname, lastname, password } = req.body;
  if (!username || !firstname || !lastname || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }
  const existing = await User.findOne({ username });
  if (existing) {
    return res.status(409).json({ error: "Username already exists" });
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({
    username,
    firstname,
    lastname,
    password: hashed,
    createon: new Date().toLocaleString()
  });
  return res.json({ message: "Signup successful", user: { username: user.username } });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  return res.json({
    message: "Login successful",
    user: { username: user.username, firstname: user.firstname, lastname: user.lastname }
  });
});

module.exports = router;
