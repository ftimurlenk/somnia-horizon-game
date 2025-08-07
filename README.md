# Somnia Horizon

![Somnia Horizon Gameplay](https://i.imgur.com/R3ZpWbY.png)

**Somnia Horizon** is a rogue-like, action-packed space shooter that runs in your browser. Survive against endless waves of enemies, upgrade your ship, and etch your name among legends by saving your score to the decentralized leaderboard on the Somnia Testnet.

This project was developed as a full-stack game, combining modern web technologies with Web3 concepts.

## ✨ Features

* **Endless Gameplay:** Face increasingly difficult waves of enemies and epic, periodic boss battles.
* **Rogue-like Progression:** Choose one of three random upgrades each time you level up to create a unique and powerful build.
* **On-Chain Leaderboard:** High scores are recorded on a smart contract on the Somnia Testnet via a cheat-protected backend.
* **Wallet Integration:** Utilizes MetaMask for player identity and score submission.
* **Modern UI:** A sleek and responsive user interface built with `shadcn/ui`.
* **Immersive Audio:** Features background music and satisfying sound effects for gameplay actions.
* **Mobile Support:** Fully playable on mobile devices with a virtual joystick.

## 💻 Tech Stack

The project consists of three main components: Frontend (Game), Backend, and a Smart Contract.

* **Frontend (The Game):**
    * [Next.js](https://nextjs.org/) – React Framework
    * [TypeScript](https://www.typescriptlang.org/) – Type Safety
    * [Tailwind CSS](https://tailwindcss.com/) – CSS Framework
    * [shadcn/ui](https://ui.shadcn.com/) – UI Components
    * [ethers.js](https://ethers.io/) – Blockchain Interaction

* **Backend:**
    * [Node.js](https://nodejs.org/) – JavaScript Runtime
    * [Express.js](https://expressjs.com/) – API Framework
    * [ethers.js](https://ethers.io/) – Secure Smart Contract Calls

* **Blockchain:**
    * [Solidity](https://soliditylang.org/) – Smart Contract Language
    * [Hardhat](https://hardhat.org/) – Development & Deployment Environment
    * **Somnia Testnet** – The network where the project is deployed.

* **Deployment:**
    * [Nginx](https://www.nginx.com/) – Reverse Proxy & Web Server
    * [PM2](https://pm2.keymetrics.io/) – Process Manager
    * [Certbot](https://certbot.eff.org/) – Free SSL Certificates

## 🏛️ Project Architecture

The system operates on a hybrid architecture that combines security with decentralization:

1.  **Player (Frontend):** Plays the game and, upon completion, submits a request to save the score.
2.  **Backend API:** Receives the request from the frontend. After performing necessary validation (e.g., cheat detection), it calls the smart contract using a securely stored admin wallet.
3.  **Smart Contract (Somnia Testnet):** Only accepts transactions from the authorized backend server and immutably records the score on the blockchain.
4.  **Leaderboard Display:** The frontend reads data directly from the smart contract's view functions on the Somnia Testnet to display the leaderboard, ensuring data transparency.
