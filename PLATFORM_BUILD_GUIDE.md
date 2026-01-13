# Multi-Platform Build Guide

## Overview
The application now supports two separate platforms:
- **LabelRX.app** (User Platform): For end users only
- **LabelRX.admin** (Admin Platform): For administrators and reviewers

## Build Scripts

### For LabelRX.app (User Platform)
```bash
cp .env.user .env
npm run build
```

### For LabelRX.admin (Admin Platform)  
```bash
cp .env.admin .env
npm run build
```

## Development

### User Platform Development
```bash
cp .env.user .env
npm run dev
```

### Admin Platform Development
```bash
cp .env.admin .env
npm run dev
```

## Deployment Strategy
Each platform should be deployed separately:
1. Build for user platform → Deploy to `labelrx.app`
2. Build for admin platform → Deploy to `admin.labelrx.app`

## Platform Features

### LabelRX.app (User Platform)
- Clean, simplified interface for end users
- Routes: `/`, `/dashboard`, `/history`, `/notification`, `/account`, `/plan`
- Only shows user-relevant features
- Automatically redirects non-users to admin platform

### LabelRX.admin (Admin Platform)
- Comprehensive dashboard for administrators and reviewers
- Routes: `/`, `/admin/*`, `/reviewer/*`, `/notification`, `/account`
- Shows both admin and reviewer functionality
- Automatically redirects regular users to user platform
- Role-based access control within the platform

## Authentication Flow
- Users logging into the wrong platform are automatically redirected
- Cross-platform access is prevented via platform detection
- Each platform maintains its own navigation and routing structure

## Environment Variables
- `.env.template`: Base configuration with shared Supabase settings
- `.env.user`: User platform config (inherits from template + VITE_PLATFORM=user)
- `.env.admin`: Admin platform config (inherits from template + VITE_PLATFORM=admin)

## Code Organization
- **Navigation Logic**: Centralized in `src/utils/navigation.ts`
- **Platform Detection**: `src/utils/platform.ts` handles route-based platform detection
- **Shared Components**: Role-based sidebar and platform-aware routing