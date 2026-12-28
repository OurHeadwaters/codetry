const WIDTH = 1280;
const HEIGHT = 720;

function fitWithEllipsis(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  let value = text.trim();
  if (context.measureText(value).width <= maxWidth) return value;
  while (value.length > 1 && context.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

function wrapTitle(context: CanvasRenderingContext2D, title: string, maxWidth: number) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (let index = 0; index < words.length; index += 1) {
    const candidate = current ? `${current} ${words[index]}` : words[index];
    if (current && context.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = words[index];
      if (lines.length === 2) {
        lines[1] = fitWithEllipsis(context, [current, ...words.slice(index + 1)].join(' '), maxWidth);
        return lines;
      }
    } else {
      current = candidate;
    }
  }

  if (current) lines.push(current);
  if (lines.length > 2) {
    lines[1] = fitWithEllipsis(context, lines.slice(1).join(' '), maxWidth);
    return lines.slice(0, 2);
  }
  return lines.length ? lines : ['Untitled song'];
}

function wrapLyrics(context: CanvasRenderingContext2D, lyrics: string, maxWidth: number) {
  const lines: string[] = [];
  for (const paragraph of lyrics.replace(/\r\n?/g, '\n').split('\n')) {
    if (!paragraph.trim()) {
      if (lines.length && lines[lines.length - 1] !== '') lines.push('');
      continue;
    }
    let current = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && context.measureText(candidate).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  while (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function drawLyricsCard(context: CanvasRenderingContext2D, title: string, album: string, creator: string, lyrics: string) {
  const panel = { x: 58, y: 44, width: WIDTH - 116, height: HEIGHT - 88 };
  context.fillStyle = 'rgba(255, 255, 252, 0.97)';
  context.fillRect(panel.x, panel.y, panel.width, panel.height);
  context.strokeStyle = 'rgba(30, 43, 36, 0.18)';
  context.lineWidth = 2;
  context.strokeRect(panel.x, panel.y, panel.width, panel.height);

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.shadowColor = 'transparent';
  context.fillStyle = '#17231e';
  const titleText = title.trim() || 'Untitled song';
  context.font = `600 ${titleText.length > 44 ? 40 : 48}px Georgia, serif`;
  const titleLines = wrapTitle(context, titleText, panel.width - 112);
  const titleLineHeight = 52;
  titleLines.forEach((line, index) => context.fillText(line, WIDTH / 2, panel.y + 48 + titleLineHeight * (index + 0.5), panel.width - 112));

  const metadata = [album.trim(), creator.trim() ? `by ${creator.trim()}` : ''].filter(Boolean).join(' · ');
  const lyricsTop = panel.y + 68 + titleLines.length * titleLineHeight;
  if (metadata) {
    context.font = '500 22px Georgia, serif';
    context.fillStyle = '#526158';
    context.fillText(fitWithEllipsis(context, metadata, panel.width - 120), WIDTH / 2, lyricsTop, panel.width - 120);
  }

  const bodyTop = lyricsTop + (metadata ? 35 : 14);
  const bodyHeight = panel.y + panel.height - 34 - bodyTop;
  const bodyWidth = panel.width - 112;
  const minimumFontSize = 13;
  let fontSize = 28;
  let lines: string[] = [];
  for (; fontSize >= minimumFontSize; fontSize -= 1) {
    context.font = `500 ${fontSize}px Georgia, serif`;
    lines = wrapLyrics(context, lyrics, bodyWidth);
    if (lines.length * fontSize * 1.32 <= bodyHeight) break;
  }
  context.font = `500 ${Math.max(minimumFontSize, fontSize)}px Georgia, serif`;
  context.fillStyle = '#24342c';
  const lineHeight = Math.max(17, Math.max(minimumFontSize, fontSize) * 1.32);
  const maxLines = Math.max(1, Math.floor(bodyHeight / lineHeight));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = fitWithEllipsis(context, `${lines[maxLines - 1]} …`, bodyWidth);
  }
  const visibleHeight = lines.length * lineHeight;
  const firstLineY = bodyTop + Math.max(0, (bodyHeight - visibleHeight) / 2) + lineHeight / 2;
  lines.forEach((line, index) => {
    if (line) context.fillText(line, WIDTH / 2, firstLineY + lineHeight * index, bodyWidth);
  });
}

export async function createCoverTitleCard(cover: Blob, title: string, album = '', creator = '', lyrics = ''): Promise<Blob> {
  let image: ImageBitmap;
  try {
    let timedOut=false;
    const decoding=createImageBitmap(cover).then(bitmap=>{
      if(timedOut){bitmap.close();throw new Error('Cover image decoding timed out. Choose a smaller image and retry.');}
      return bitmap;
    });
    let timeout:number;
    const deadline=new Promise<ImageBitmap>((_,reject)=>{
      timeout=window.setTimeout(()=>{
        timedOut=true;
        reject(new Error('Cover image decoding timed out. Choose a smaller image and retry.'));
      },30_000);
    });
    try{image=await Promise.race([decoding,deadline]);}
    finally{window.clearTimeout(timeout!);}
  } catch(error) {
    if(error instanceof Error&&error.message.includes('timed out'))throw error;
    throw new Error('That cover image could not be opened. Choose a JPG, PNG, or WebP image.');
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare the MP4 cover image in this browser.');

    context.fillStyle = '#14231f';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    const scale = Math.min(WIDTH / image.width, HEIGHT / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    context.drawImage(image, (WIDTH - drawWidth) / 2, (HEIGHT - drawHeight) / 2, drawWidth, drawHeight);

    if (lyrics.trim()) {
      drawLyricsCard(context, title, album, creator, lyrics.trim());
    } else {
      const titleText = title.trim() || 'Untitled song';
      const fontSize = titleText.length > 44 ? 42 : 52;
      context.font = `600 ${fontSize}px Georgia, serif`;
      const lines = wrapTitle(context, titleText, WIDTH - 144);
      const lineHeight = fontSize * 1.18;
      const metadataLines = [album.trim(), creator.trim() ? `by ${creator.trim()}` : ''].filter(Boolean);
      const metadataLineHeight = 30;
      const metadataGap = metadataLines.length ? 13 : 0;
      const titleHeight = lines.length * lineHeight;
      const metadataHeight = metadataLines.length * metadataLineHeight;
      const titleTop = HEIGHT - 44 - titleHeight - metadataGap - metadataHeight;
      const gradient = context.createLinearGradient(0, HEIGHT * 0.55, 0, HEIGHT);
      gradient.addColorStop(0, 'rgba(8, 16, 13, 0)');
      gradient.addColorStop(1, 'rgba(8, 16, 13, 0.88)');
      context.fillStyle = gradient;
      context.fillRect(0, HEIGHT * 0.55, WIDTH, HEIGHT * 0.45);

      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillStyle = '#fffdf5';
      context.shadowColor = 'rgba(0, 0, 0, 0.55)';
      context.shadowBlur = 12;
      lines.forEach((line, index) => context.fillText(line, WIDTH / 2, titleTop + lineHeight * (index + 0.5), WIDTH - 120));
      context.font = '500 25px Georgia, serif';
      metadataLines.forEach((line, index) => {
        const fittedLine = fitWithEllipsis(context, line, WIDTH - 160);
        context.fillText(fittedLine, WIDTH / 2, titleTop + titleHeight + metadataGap + metadataLineHeight * (index + 0.5), WIDTH - 140);
      });
    }

    return await new Promise<Blob>((resolve, reject) => {
      const timeout=window.setTimeout(()=>reject(new Error('Preparing the cover image timed out. Choose a smaller image and retry.')),30_000);
      canvas.toBlob(blob => {
        window.clearTimeout(timeout);
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the cover image.'));
      }, 'image/jpeg', 0.9);
    });
  } finally {
    image.close();
  }
}
