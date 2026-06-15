const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 41113;

const DATA_DIR = path.join(__dirname, 'data');
const SECRETS_FILE = path.join(DATA_DIR, 'secrets.json');
const LETTERS_FILE = path.join(DATA_DIR, 'letters.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(SECRETS_FILE)) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify([]));
}

if (!fs.existsSync(LETTERS_FILE)) {
  fs.writeFileSync(LETTERS_FILE, JSON.stringify([]));
}

app.use(cors());
app.use(express.json());

function readSecrets() {
  const data = fs.readFileSync(SECRETS_FILE, 'utf8');
  return JSON.parse(data);
}

function writeSecrets(secrets) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify(secrets, null, 2));
}

function readLetters() {
  const data = fs.readFileSync(LETTERS_FILE, 'utf8');
  return JSON.parse(data);
}

function writeLetters(letters) {
  fs.writeFileSync(LETTERS_FILE, JSON.stringify(letters, null, 2));
}

function generatePickupCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
    if (i === 3) code += '-';
  }
  return code;
}

app.post('/api/secrets', (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '秘密内容不能为空' });
    }

    const secrets = readSecrets();
    const newSecret = {
      id: uuidv4(),
      content: content.trim(),
      status: '已宽恕',
      createdAt: new Date().toISOString()
    };

    secrets.push(newSecret);
    writeSecrets(secrets);

    res.json({
      success: true,
      message: '你的秘密已被宽恕',
      secret: newSecret
    });
  } catch (error) {
    console.error('保存秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/secrets/random', (req, res) => {
  try {
    const secrets = readSecrets();
    const forgivenSecrets = secrets.filter(s => s.status === '已宽恕');

    if (forgivenSecrets.length === 0) {
      return res.json({
        hasSecret: false,
        message: '还没有被宽恕的秘密，成为第一个分享的人吧'
      });
    }

    const randomIndex = Math.floor(Math.random() * forgivenSecrets.length);
    const randomSecret = forgivenSecrets[randomIndex];

    res.json({
      hasSecret: true,
      secret: {
        id: randomSecret.id,
        content: randomSecret.content,
        status: randomSecret.status
      }
    });
  } catch (error) {
    console.error('获取随机秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.post('/api/letters', (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '信件内容不能为空' });
    }

    const letters = readLetters();
    let pickupCode;
    do {
      pickupCode = generatePickupCode();
    } while (letters.some(l => l.pickupCode === pickupCode));

    const newLetter = {
      id: uuidv4(),
      content: content.trim(),
      pickupCode: pickupCode,
      createdAt: new Date().toISOString()
    };

    letters.push(newLetter);
    writeLetters(letters);

    res.json({
      success: true,
      message: '信件已安全存入树洞',
      pickupCode: pickupCode
    });
  } catch (error) {
    console.error('保存信件时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/letters/:code', (req, res) => {
  try {
    const { code } = req.params;
    const normalizedCode = code.toUpperCase().trim();

    const letters = readLetters();
    const letter = letters.find(l => l.pickupCode === normalizedCode);

    if (!letter) {
      return res.json({
        found: false,
        message: '好像找不到这封信呢，再检查一下取信码是不是输错啦？'
      });
    }

    res.json({
      found: true,
      letter: {
        content: letter.content,
        createdAt: letter.createdAt
      }
    });
  } catch (error) {
    console.error('获取信件时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`忏悔室后端服务运行在 http://localhost:${PORT}`);
});
