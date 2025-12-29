const express = require('express')
const path = require('path')
const bcrypt = require('bcrypt')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
app.use(express.json())

const dbpath = path.join(__dirname, 'userData.db')
let db = null

const init = async () => {
  try {
    db = await open({
      filename: dbpath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Running')
    })
  } catch (e) {
    console.log(`DB Error : ${e}`)
    process.exit(1)
  }
}
init()

app.post('/register', async (req, res) => {
  const {username, name, password, gender, location} = req.body
  
  if (password.length < 5) {
    return res.status(400),
    res.send('Password is too short')
  }
  const hashedPassword = await bcrypt.hash(password, 10)
  const selectUser = `
  SELECT * FROM user WHERE username = '${username}'`
  const dbUser = await db.get(selectUser)
  if (dbUser === undefined) {
    const registerUser = `
  INSERT INTO user
  (username, name, password, gender, location)
  VALUES(
    '${username}',
    '${name}',
    '${hashedPassword}',
    '${gender}',
    '${location}'
  )
  `
    await db.run(registerUser)
    res.status(200)
    res.send('User created successfully')
  } else {
    res.status(400)
    res.send('User already exists')
  }

  
  
})

app.post('/login', async (req, res) => {
  const {username, password} = req.body
  const selectUserQ = `SELECT * FROM user WHERE username = '${username}'`
  const dbUser = await db.get(selectUserQ)

  if (dbUser === undefined) {
    res.status(400)
    res.send('Invalid user')
  } else {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === true) {
      res.status(200)
      res.send('Login success!')
    } else {
      res.status(400)
      res.send('Invalid password')
    }
  }
})

app.put('/change-password', async (req, res) => {
  const {username, oldPassword, newPassword} = req.body
  const selectUserQ = `SELECT * FROM user WHERE username = '${username}'`
  const dbUser = await db.get(selectUserQ)

  if (dbUser === undefined) {
    
    res.status(400)
    res.send('Invalid user')
  } else {
    const isOldPasswordMatched = await bcrypt.compare(oldPassword, dbUser.password)
    if (isOldPasswordMatched === true) {
      if (newPassword.length < 5) {
        res.status(400)
        res.send('Password is too short')
      } else {
        const hashedNewPassword = await bcrypt.hash(newPassword,10)
        const updatePass = `
        UPDATE user
        
        SET password = '${hashedNewPassword}'
        WHERE username = '${username}'`
        await db.run(updatePass)
        res.status(200)
        res.send('Password updated')
      }
    } else {
      res.status(400)
      res.send('Invalid current password')
    }
  }
})
module.exports =app