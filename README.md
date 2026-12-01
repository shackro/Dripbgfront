# 🍔 Drip Burgers Menu - Digmenu 1.2

A modern, responsive restaurant menu web application built with React, Vite, and TailwindCSS.

## 🚀 Quick Start

```bash
cd Digmenu_1.2
npm run dev
```

Open http://localhost:5173 in your browser.

## 📋 Documentation

- **[SETUP.md](./SETUP.md)** - Requirements, local setup, build, deployment, and demo limitations

## ✨ Features

- 🎨 Modern, responsive UI with TailwindCSS
- 🌙 Dark mode support
- 🛒 Shopping cart functionality
- 📱 Mobile-optimized
- ⚡ Fast development with Vite & HMR
- 🎭 Smooth animations with Framer Motion
- 🎯 Type-safe with path aliases (@/...)
- 🏪 Ready for backend API integration

## 🛠️ Tech Stack

- **React 18.2** - UI framework
- **Vite 5** - Build tool & dev server
- **TailwindCSS 3.4** - Styling
- **React Router 6.14** - Client-side routing
- **Zustand 4.4** - State management
- **Framer Motion 10.12** - Animations
- **Lucide React 0.253** - Icons

## 📦 Available Scripts

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Build for production (dist/)
npm run preview  # Preview production build locally
./dev.sh         # Quick start script
```

## 🗺️ Routes

- `/` - Home
- `/menu` - Browse menu items
- `/dish/:id` - View dish details
- Cart and checkout open in the bottom drawer after adding a menu item
- `/table/:tableId` - Table ordering
- `/brand` - About/brand page
- `/orders` - Order history for this browser session
- `/receipt/:orderId` - Digital receipt
- `/staff/login` - Staff sign-in
- `/staff` - Authenticated order and payment-record board
- `/kitchen` - Authenticated kitchen order display
- `/admin` - Manager inventory, promotions, and staff management

## 💾 Development Mode

The menu is read from Strapi through the FastAPI menu feed. Live checkout and staff operations use the Express + PostgreSQL `restaurant-engine`. Configure `VITE_MENU_API_URL` and `VITE_OPERATIONS_API_URL` using `.env.example`; order totals are validated by the server against current CMS prices.

- 60+ menu items
- 9 categories
- 120+ images from Unsplash
- Full brand/about data

The Strapi menu CMS and Express + PostgreSQL engine are cloned separately to `../restaurant-menu-cms` and `../restaurant-engine`. The FastAPI service in `services/menu-api` provides the normalized public menu feed; the engine owns orders and staff operations. Customer receipt details in the browser remain session-scoped. See [SETUP.md](./SETUP.md) and the engine [README](../restaurant-engine/README.md) for local setup and menu management.

## 🚀 Deployment

### Vercel (Pre-configured)
Push to GitHub and connect to Vercel. Config in `vercel.json`.

### Other Platforms
```bash
npm run build
# Deploy dist/ folder to your host
```

## 📝 Environment Setup

The app can display a bundled demo catalog, but placing a shared restaurant order requires the configured menu feed and Express engine. Staff sign-in requires a manager account bootstrapped in the local PostgreSQL database. There is no online payment or M-Pesa Daraja integration. See [SETUP.md](./SETUP.md) for setup and operational limitations.

## 🔗 Project Structure

```
src/
├── api/         - API integration & mock data
├── components/  - Reusable React components
├── pages/       - Full page views
├── store/       - Zustand state management
├── context/     - React Context (Currency)
├── lib/         - Mock data & utilities
├── utils/       - Helper functions
└── App.jsx      - Main app component
```

## 🐛 Troubleshooting

**Port in use?**
```bash
npm run dev -- --port 5174
```

**Dependencies issue?**
```bash
npm install
```

**Need help?** Check [SETUP.md](./SETUP.md) for setup and troubleshooting instructions.

## 📚 Learn More

- [Vite Documentation](https://vitejs.dev)
- [React Documentation](https://react.dev)
- [TailwindCSS Documentation](https://tailwindcss.com)
- [React Router Documentation](https://reactrouter.com)

---

**Status**: ✅ Ready for development  
**Last Updated**: 2026-09-27
