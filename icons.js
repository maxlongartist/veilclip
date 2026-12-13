import sharp from 'sharp'
const logo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="32" fill="#115e59"/><path d="M26 32L64 100 102 32" fill="none" stroke="#fff" stroke-width="15" stroke-linejoin="round"/><rect x="19" y="52" width="90" height="22" rx="7" fill="#99f6e4" stroke="#115e59" stroke-width="5"/></svg>`)
for (const size of [16,48,128]) await sharp(logo).resize(size).png().toFile('extension/'+size+'.png')
