import { createCanvas, SKRSContext2D } from '@napi-rs/canvas';
import { CaptchaResult } from '../../types/index.js';
import { generateCode, generateSalt, hashWithSalt } from '../../utils/crypto.js';

// Register default fonts
try {
  // Note: In production, you may want to load custom fonts
  // GlobalFonts.registerFromPath('./fonts/DejaVuSans.ttf', 'DejaVu Sans');
} catch (error) {
  // Font loading is optional
}

/**
 * Generate a captcha image with random code
 */
export function generateCaptcha(length: number = 6): CaptchaResult {
  const code = generateCode(length);
  const salt = generateSalt();
  const hash = hashWithSalt(code, salt);

  const canvas = createCanvas(300, 100);
  const ctx = canvas.getContext('2d');

  // Draw gradient background
  const gradient = ctx.createLinearGradient(0, 0, 300, 100);
  gradient.addColorStop(0, '#667eea');
  gradient.addColorStop(1, '#764ba2');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 300, 100);

  // Add random distortion lines
  drawDistortionLines(ctx);

  // Draw code with random rotation and positioning
  drawCode(ctx, code);

  // Add noise
  addNoise(ctx, 150);

  const buffer = canvas.toBuffer('image/png');

  return {
    text: code,
    buffer,
    hash,
    salt,
  };
}

/**
 * Draw random distortion lines across the canvas
 */
function drawDistortionLines(ctx: SKRSContext2D): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;

  for (let i = 0; i < 8; i++) {
    ctx.beginPath();

    // Random start position
    const startX = Math.random() * 300;
    const startY = Math.random() * 100;
    ctx.moveTo(startX, startY);

    // Create bezier curve with random control points
    const cp1x = Math.random() * 300;
    const cp1y = Math.random() * 100;
    const cp2x = Math.random() * 300;
    const cp2y = Math.random() * 100;
    const endX = Math.random() * 300;
    const endY = Math.random() * 100;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
    ctx.stroke();
  }
}

/**
 * Draw captcha code with random transformations
 */
function drawCode(ctx: SKRSContext2D, code: string): void {
  const charWidth = 300 / code.length;
  const baseY = 65;

  for (let i = 0; i < code.length; i++) {
    ctx.save();

    // Random position offset
    const x = charWidth * i + charWidth / 2 + (Math.random() - 0.5) * 10;
    const y = baseY + (Math.random() - 0.5) * 15;

    // Move to character position
    ctx.translate(x, y);

    // Random rotation (-20 to 20 degrees)
    const rotation = (Math.random() - 0.5) * 0.7;
    ctx.rotate(rotation);

    // Random font size (32-42px)
    const fontSize = 32 + Math.random() * 10;
    ctx.font = `bold ${fontSize}px Arial, sans-serif`;

    // White text with shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code[i], 0, 0);

    ctx.restore();
  }
}

/**
 * Add random noise dots to the canvas
 */
function addNoise(ctx: SKRSContext2D, density: number): void {
  for (let i = 0; i < density; i++) {
    const x = Math.random() * 300;
    const y = Math.random() * 100;
    const size = Math.random() * 2;

    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.5})`;
    ctx.fillRect(x, y, size, size);
  }
}

/**
 * Generate a math-based captcha (alternative to image captcha)
 */
export function generateMathCaptcha(): CaptchaResult {
  const num1 = Math.floor(Math.random() * 10) + 1;
  const num2 = Math.floor(Math.random() * 10) + 1;
  const operators = ['+', '-'];
  const operator = operators[Math.floor(Math.random() * operators.length)];

  let answer: number;
  switch (operator) {
    case '+':
      answer = num1 + num2;
      break;
    case '-':
      answer = Math.max(num1, num2) - Math.min(num1, num2);
      break;
    default:
      answer = num1 + num2;
  }

  const question = `${Math.max(num1, num2)} ${operator} ${Math.min(num1, num2)}`;
  const salt = generateSalt();
  const hash = hashWithSalt(answer.toString(), salt);

  // Create simple canvas with math question
  const canvas = createCanvas(300, 100);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#5865F2';
  ctx.fillRect(0, 0, 300, 100);

  // Question text
  ctx.font = 'bold 36px Arial';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${question} = ?`, 150, 50);

  const buffer = canvas.toBuffer('image/png');

  return {
    text: answer.toString(),
    buffer,
    hash,
    salt,
  };
}
