<template>
  <div class="treehole-container">
    <div class="card treehole-card">
      <div class="card-header">
        <span class="icon">🕳️</span>
        <h2>匿名树洞信箱</h2>
        <p class="subtitle">写下只属于你的私密信件，凭取信码悄悄取回</p>
      </div>

      <div class="tabs">
        <button
          class="tab-btn"
          :class="{ active: currentTab === 'write' }"
          @click="currentTab = 'write'"
        >
          ✉️ 写一封信
        </button>
        <button
          class="tab-btn"
          :class="{ active: currentTab === 'pickup' }"
          @click="currentTab = 'pickup'"
        >
          📬 取一封信
        </button>
      </div>

      <transition name="fade" mode="out-in">
        <div v-if="currentTab === 'write'" key="write">
          <div v-if="!submitted">
            <div class="form-group">
              <textarea
                v-model="letterContent"
                class="letter-input"
                placeholder="在这里写下你的心事...&#10;&#10;也许是不愿与人说的烦恼，&#10;也许是默默许下的心愿，&#10;也许只是一段想珍藏的记忆..."
                rows="8"
                :disabled="submitting"
              ></textarea>
              <div class="char-count">
                {{ letterContent.length }} / 2000
              </div>
            </div>

            <div v-if="writeError" class="error-message">
              {{ writeError }}
            </div>

            <div class="form-actions">
              <button
                class="btn btn-primary submit-btn"
                @click="submitLetter"
                :disabled="submitting || !letterContent.trim() || letterContent.length > 2000"
              >
                <span v-if="submitting">
                  <span class="btn-spinner"></span>
                  存入中...
                </span>
                <span v-else>
                  🌰 投入树洞
                </span>
              </button>
            </div>
          </div>

          <div v-else class="submitted-view">
            <div class="success-icon">✅</div>
            <p class="success-title">信件已安全存入树洞</p>
            <p class="success-tip">请妥善保管以下取信码，凭它随时取回你的信</p>

            <div class="pickup-code-box">
              <div class="code-label">你的取信码</div>
              <div class="code-value" @click="copyCode">
                {{ pickupCode }}
                <span class="copy-hint" v-if="!copied">（点击复制）</span>
                <span class="copy-hint copied" v-else>✓ 已复制</span>
              </div>
            </div>

            <div class="warning-box">
              <p>⚠️ 温馨提示：取信码是唯一凭证，丢失后无法找回信件哦</p>
            </div>

            <div class="form-actions">
              <button class="btn btn-secondary" @click="resetWriteForm">
                再写一封
              </button>
              <button class="btn btn-primary" @click="goPickup">
                去取信
              </button>
            </div>
          </div>
        </div>

        <div v-else key="pickup">
          <div v-if="!fetchedLetter">
            <div class="form-group">
              <label class="input-label">请输入取信码</label>
              <input
                v-model="inputCode"
                class="code-input"
                type="text"
                placeholder="例如：AB3X-7K9M"
                :disabled="fetching"
                maxlength="9"
                @input="formatCode"
              />
              <p class="input-hint">8位字符，第4位后有短横杠，不区分大小写</p>
            </div>

            <div v-if="pickupMessage" class="gentle-message">
              💭 {{ pickupMessage }}
            </div>

            <div class="form-actions">
              <button
                class="btn btn-primary submit-btn"
                @click="fetchLetter"
                :disabled="fetching || !inputCode.trim()"
              >
                <span v-if="fetching">
                  <span class="btn-spinner"></span>
                  查找中...
                </span>
                <span v-else>
                  🔍 取出信件
                </span>
              </button>
            </div>
          </div>

          <div v-else class="letter-view">
            <div class="letter-meta">
              <span class="meta-item">📅 {{ formatTime(fetchedLetter.createdAt) }}</span>
            </div>
            <div class="letter-content">
              {{ fetchedLetter.content }}
            </div>
            <div class="form-actions">
              <button class="btn btn-secondary" @click="resetPickupForm">
                再取一封
              </button>
              <button class="btn btn-primary" @click="currentTab = 'write'">
                去写信
              </button>
            </div>
          </div>
        </div>
      </transition>

      <div class="tips">
        <p>🔒 所有信件均加密存储，不会在任何公开页面显示</p>
        <p>🌙 树洞会安静地替你保管，直到你亲自来取</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const currentTab = ref('write')

const letterContent = ref('')
const submitting = ref(false)
const writeError = ref('')
const submitted = ref(false)
const pickupCode = ref('')
const copied = ref(false)

const inputCode = ref('')
const fetching = ref(false)
const pickupMessage = ref('')
const fetchedLetter = ref(null)

async function submitLetter() {
  if (!letterContent.value.trim()) {
    writeError.value = '请写下你想说的话'
    return
  }

  if (letterContent.value.length > 2000) {
    writeError.value = '内容不能超过2000字'
    return
  }

  submitting.value = true
  writeError.value = ''

  try {
    const response = await fetch('/api/letters', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: letterContent.value
      })
    })

    const data = await response.json()

    if (response.ok && data.success) {
      pickupCode.value = data.pickupCode
      submitted.value = true
    } else {
      writeError.value = data.error || '存入失败，请稍后重试'
    }
  } catch (err) {
    console.error('存入失败:', err)
    writeError.value = '无法连接到服务器，请稍后重试'
  } finally {
    submitting.value = false
  }
}

function copyCode() {
  navigator.clipboard.writeText(pickupCode.value).then(() => {
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  }).catch(() => {
    const textarea = document.createElement('textarea')
    textarea.value = pickupCode.value
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  })
}

function resetWriteForm() {
  letterContent.value = ''
  submitted.value = false
  pickupCode.value = ''
  copied.value = false
  writeError.value = ''
}

function goPickup() {
  currentTab.value = 'pickup'
  inputCode.value = ''
  pickupMessage.value = ''
  fetchedLetter.value = null
}

function formatCode() {
  let value = inputCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (value.length > 4) {
    value = value.slice(0, 4) + '-' + value.slice(4, 8)
  }
  inputCode.value = value
}

async function fetchLetter() {
  const code = inputCode.value.trim()
  if (!code) {
    pickupMessage.value = '请先输入取信码哦'
    return
  }

  fetching.value = true
  pickupMessage.value = ''

  try {
    const response = await fetch(`/api/letters/${encodeURIComponent(code)}`)
    const data = await response.json()

    if (response.ok) {
      if (data.found) {
        fetchedLetter.value = data.letter
      } else {
        pickupMessage.value = data.message || '没找到对应的信件呢'
      }
    } else {
      pickupMessage.value = '出了点小状况，等一下再试试好吗？'
    }
  } catch (err) {
    console.error('取信失败:', err)
    pickupMessage.value = '暂时连接不上树洞，等一下再试试好吗？'
  } finally {
    fetching.value = false
  }
}

function resetPickupForm() {
  inputCode.value = ''
  pickupMessage.value = ''
  fetchedLetter.value = null
}

function formatTime(isoString) {
  const date = new Date(isoString)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${h}:${min}`
}
</script>

<style scoped>
.treehole-container {
  width: 100%;
  max-width: 600px;
}

.treehole-card {
  animation: slideUp 0.6s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  text-align: center;
  margin-bottom: 25px;
}

.icon {
  font-size: 56px;
  display: block;
  margin-bottom: 15px;
}

.card-header h2 {
  color: #333;
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 10px;
}

.subtitle {
  color: #666;
  font-size: 15px;
  line-height: 1.6;
}

.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  background: #f5f5f5;
  padding: 6px;
  border-radius: 14px;
}

.tab-btn {
  flex: 1;
  padding: 12px 16px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #666;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: inherit;
}

.tab-btn:hover {
  color: #333;
}

.tab-btn.active {
  background: white;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.form-group {
  margin-bottom: 25px;
  position: relative;
}

.input-label {
  display: block;
  color: #555;
  font-size: 14px;
  margin-bottom: 10px;
  font-weight: 500;
}

.letter-input {
  width: 100%;
  padding: 20px;
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  font-size: 16px;
  font-family: inherit;
  resize: none;
  transition: all 0.3s ease;
  line-height: 1.8;
  background: #fafafa;
  box-sizing: border-box;
}

.letter-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.letter-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.letter-input::placeholder {
  color: #aaa;
  line-height: 1.8;
}

.code-input {
  width: 100%;
  padding: 16px 20px;
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  font-size: 20px;
  font-family: 'Courier New', monospace;
  letter-spacing: 3px;
  text-align: center;
  transition: all 0.3s ease;
  background: #fafafa;
  box-sizing: border-box;
  font-weight: 600;
  color: #667eea;
}

.code-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.code-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.code-input::placeholder {
  color: #bbb;
  letter-spacing: 2px;
  font-weight: 400;
  font-size: 16px;
}

.input-hint {
  margin-top: 10px;
  color: #999;
  font-size: 13px;
  text-align: center;
}

.char-count {
  position: absolute;
  bottom: 10px;
  right: 15px;
  font-size: 13px;
  color: #999;
}

.error-message {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  font-size: 14px;
  border-left: 4px solid #dc2626;
}

.gentle-message {
  background: linear-gradient(135deg, #fef3e7 0%, #fdf4ff 100%);
  color: #92400e;
  padding: 14px 20px;
  border-radius: 12px;
  margin-bottom: 20px;
  font-size: 14px;
  line-height: 1.6;
  border: 1px solid #fde68a;
}

.form-actions {
  text-align: center;
  margin-top: 25px;
}

.submit-btn {
  min-width: 200px;
  font-size: 18px;
  padding: 15px 40px;
}

.btn-spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.submitted-view {
  text-align: center;
  padding: 10px 0;
}

.success-icon {
  font-size: 64px;
  margin-bottom: 15px;
  animation: pop 0.5s ease;
}

@keyframes pop {
  0% { transform: scale(0); }
  60% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

.success-title {
  font-size: 22px;
  color: #333;
  font-weight: 600;
  margin-bottom: 8px;
}

.success-tip {
  color: #666;
  font-size: 15px;
  margin-bottom: 30px;
}

.pickup-code-box {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 25px 20px;
  margin-bottom: 20px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.pickup-code-box:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
}

.code-label {
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  margin-bottom: 10px;
}

.code-value {
  color: white;
  font-size: 32px;
  font-family: 'Courier New', monospace;
  font-weight: 700;
  letter-spacing: 4px;
}

.copy-hint {
  display: block;
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0;
  margin-top: 8px;
  color: rgba(255, 255, 255, 0.8);
  font-family: inherit;
}

.copy-hint.copied {
  color: #a7f3d0;
}

.warning-box {
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 10px;
  padding: 12px 16px;
  margin-bottom: 20px;
}

.warning-box p {
  color: #92400e;
  font-size: 13px;
  margin: 0;
  line-height: 1.6;
}

.letter-view {
  animation: fadeIn 0.5s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.letter-meta {
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px dashed #e0e0e0;
}

.meta-item {
  color: #888;
  font-size: 14px;
}

.letter-content {
  background: #faf9f6;
  border: 1px solid #f0ebe0;
  border-radius: 12px;
  padding: 25px 20px;
  line-height: 2;
  color: #333;
  font-size: 16px;
  white-space: pre-wrap;
  word-break: break-word;
  min-height: 150px;
  font-family: 'Georgia', serif;
}

.tips {
  background: linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%);
  padding: 18px;
  border-radius: 15px;
  margin-top: 25px;
  border-left: 4px solid #8b5cf6;
}

.tips p {
  color: #5b21b6;
  font-size: 14px;
  margin-bottom: 6px;
  line-height: 1.6;
}

.tips p:last-child {
  margin-bottom: 0;
}
</style>
