const express = require('express');
const router = express.Router();
const multer = require('../config/multer');
const fs = require('fs');
const config = require('../config/blockchain');

router.post('/upload', multer.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Khong co file duoc upload'
        });
    }

    const {
        PINATA_API_KEY,
        PINATA_SECRET_API_KEY
    } = process.env;

    if (!PINATA_API_KEY || !PINATA_SECRET_API_KEY) {
        // Fallback: trả về local path nếu không có Pinata credentials
        fs.unlinkSync(req.file.path);
        return res.status(500).json({
            success: false,
            message: 'Pinata API keys chua duoc cau hinh. Vui long them PINATA_API_KEY và PINATA_SECRET_API_KEY vao file .env'
        });
    }

    try {
        const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: {
                'pinata_api_key': PINATA_API_KEY,
                'pinata_secret_api_key': PINATA_SECRET_API_KEY
            },
            body: (() => {
                const formData = new FormData();
                formData.append('file', new Blob([fs.readFileSync(req.file.path)]), req.file.originalname);
                formData.append('pinataMetadata', JSON.stringify({
                    name: `supply-chain-${Date.now()}-${req.file.originalname}`
                }));
                formData.append('pinataOptions', JSON.stringify({
                    cidVersion: 0
                }));
                return formData;
            })()
        });

        fs.unlinkSync(req.file.path);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Pinata API error:', errorText);
            return res.status(500).json({
                success: false,
                message: 'Loi upload len IPFS qua Pinata'
            });
        }

        const result = await response.json();

        res.json({
            success: true,
            data: {
                ipfsHash: result.IpfsHash,
                pinataURL: `${config.ipfs.gateway}${result.IpfsHash}`,
                fileName: req.file.originalname,
                size: req.file.size
            }
        });
    } catch (err) {
        console.error('IPFS upload error:', err);
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({
            success: false,
            message: 'Loi upload len IPFS: ' + err.message
        });
    }
});

module.exports = router;