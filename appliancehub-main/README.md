# Scana.in - Frontend

A modern Next.js frontend for the Scana.in platform - comprehensive appliance management with warranty tracking, service bookings, and customer support.

## 🎯 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Backend running on port 3001

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Open browser
# http://localhost:3000
```

## 🏗️ Project Structure

```
appliancehub/
├── src/
│   ├── app/                  # Next.js app directory
│   │   ├── login/           # Login page (connected to API)
│   │   ├── dashboard/       # Dashboard pages (connected to API)
│   │   │   ├── page.tsx     # Main dashboard
│   │   │   ├── appliances/  # Appliances management
│   │   │   ├── analytics/   # Analytics page
│   │   │   ├── support/     # Chat support
│   │   │   └── settings/    # Settings page
│   │   └── layout.tsx       # Root layout
│   ├── components/          # Reusable components
│   ├── lib/
│   │   ├── api-client.ts    # ✅ API client with authentication
│   │   ├── hooks.ts         # ✅ Custom React hooks
│   │   └── utils.ts         # Utility functions
│   └── styles/              # Global styles
├── public/                  # Static assets
├── .env.local              # ✅ Environment variables
├── .env.example            # Environment template
├── QUICK_START.md          # ✅ Quick start guide
├── API_INTEGRATION_GUIDE.md # ✅ Detailed integration guide
└── package.json
```

## 🔌 API Integration

### Connected to Backend
- ✅ **Authentication** - Login, Register, Token Management
- ✅ **Dashboard** - Statistics, Appliances, Warranty Status
- ✅ **Appliances** - CRUD operations
- ✅ **Claims** - Warranty claims management
- ✅ **Bookings** - Service booking
- ✅ **Activities** - Activity logs
- ✅ **Chat** - Customer support (prepared)

### Files
- **API Client**: `src/lib/api-client.ts` - Direct API access
- **React Hooks**: `src/lib/hooks.ts` - Custom hooks for easier usage
- **Guide**: `API_INTEGRATION_GUIDE.md` - Complete integration documentation

## 🚀 Features

### Authentication
```typescript
import { useAuth } from '@/lib/hooks';

const { user, isAuthenticated, login, logout } = useAuth();
```

### Dashboard
```typescript
import { useDashboard } from '@/lib/hooks';

const { stats, appliances, warrantyStatus, recentActivity } = useDashboard(businessId);
```

### Appliances Management
```typescript
import { useAppliances, useAppliance } from '@/lib/hooks';

const { appliances } = useAppliances(businessId);
const { appliance, documents, claims, bookings } = useAppliance(applianceId);
```

### Claims & Bookings
```typescript
import { useClaims, useBookings } from '@/lib/hooks';

const { claims, createClaim } = useClaims(applianceId);
const { bookings, createBooking } = useBookings(applianceId);
```

## 📚 Documentation

- **[QUICK_START.md](./QUICK_START.md)** - Get started in 5 minutes
- **[API_INTEGRATION_GUIDE.md](./API_INTEGRATION_GUIDE.md)** - Detailed integration guide with examples
- **Backend API Docs**: http://localhost:3001/api/docs (Swagger UI)
- **[Backend Documentation](./applianceHubBackend/API_DOCUMENTATION.md)**

## 🔧 Environment Variables

Create `.env.local` with:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_API_DOCS=http://localhost:3001/api/docs
```

See `.env.example` for all available options.

## 🛠️ Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## 🏃 Running Frontend & Backend

### Terminal 1: Backend
```bash
cd applianceHubBackend
npm run start
# Runs on http://localhost:3001
```

### Terminal 2: Frontend
```bash
npm run dev
# Runs on http://localhost:3000
```

Both should be running for full functionality.

## 🔐 Login Credentials

For development/testing:
- **Email**: `demo@appliancehub.com`
- **Password**: `password123`

> Note: Set up these credentials in the backend first

## 📊 Tech Stack

- **Framework**: Next.js 16.2.4
- **React**: 19.2.4
- **Styling**: Tailwind CSS 4
- **Animations**: Framer Motion
- **UI Components**: Lucide React
- **State Management**: React Hooks
- **API Client**: Fetch API with custom client

## 🧪 Testing API Integration

1. **Check API Connection**
   ```typescript
   // Browser console
   import { api } from '@/lib/api-client';
   const result = await api.auth.getProfile();
   console.log(result);
   ```

2. **View API Documentation**
   - Visit http://localhost:3001/api/docs

3. **Check Network Requests**
   - Open DevTools (F12)
   - Go to Network tab
   - Perform actions
   - See requests to API

## 🐛 Troubleshooting

### Backend API not responding?
```bash
# Make sure backend is running
cd applianceHubBackend
npm start

# Check if port 3001 is in use
# Windows: netstat -ano | findstr :3001
# Mac/Linux: lsof -i :3001
```

### CORS Error?
- Backend must have `app.enableCors()`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`

### 401 Unauthorized?
- Clear localStorage: `localStorage.clear()`
- Log in again
- Check token storage in DevTools

## 📝 Pages Status

| Page | Status | API Integration |
|------|--------|-----------------|
| Login | ✅ Complete | ✅ Yes |
| Dashboard | ✅ Complete | ✅ Yes |
| Appliances | 🟡 Partial | 🟡 Partial |
| Analytics | 🟡 Partial | 🟡 Partial |
| Support | 🟡 Prepared | ⏳ Pending |
| Settings | 🟡 Prepared | ⏳ Pending |

## 🚧 Next Steps

1. **Complete Page Integration**
   - [ ] Appliances detail page
   - [ ] Analytics dashboard
   - [ ] Chat support interface
   - [ ] Settings page

2. **Add Features**
   - [ ] File upload for documents
   - [ ] PDF generation
   - [ ] QR code display
   - [ ] Real-time notifications

3. **Improve UX**
   - [ ] Loading states
   - [ ] Error boundaries
   - [ ] Toast notifications
   - [ ] Form validation

4. **Production Ready**
   - [ ] Environment configuration
   - [ ] Error monitoring
   - [ ] Analytics setup
   - [ ] Performance optimization

## 🔗 Related Documentation

- [Backend API Documentation](./applianceHubBackend/README.md)
- [Backend API Integration Summary](./applianceHubBackend/API_INTEGRATION_SUMMARY.md)
- [Backend Swagger Docs](http://localhost:3001/api/docs)

## 📞 Support

For issues or questions:
1. Check [QUICK_START.md](./QUICK_START.md)
2. Read [API_INTEGRATION_GUIDE.md](./API_INTEGRATION_GUIDE.md)
3. View [Backend Documentation](./applianceHubBackend/README.md)
4. Check browser console for errors
5. Check Network tab in DevTools

## 📄 License

This project is part of the Scana.in platform.

---

**Status**: ✅ API Integration Complete - Ready for Feature Development
