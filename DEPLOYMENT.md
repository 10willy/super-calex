# CALEX'OPTIC - Deployment Guide

## 🚀 Production Deployment

This guide covers deploying the CALEX'OPTIC optical medical cabinet management system to production using Netlify.

## 📋 Pre-deployment Checklist

### 1. Database Setup
- [ ] Set up MySQL database (locally with XAMPP or cloud provider)
- [ ] Configure database connection string
- [ ] Run Prisma migrations: `npx prisma migrate deploy`
- [ ] Seed initial data: `npx prisma db seed`

### 2. Environment Variables
Set the following environment variables in your deployment platform:

```env
# Database
DATABASE_URL="mysql://username:password@host:port/calex_optic"

# Authentication
JWT_SECRET="your-secure-jwt-secret-key-minimum-256-bits"
JWT_EXPIRES_IN="24h"

# Application
NODE_ENV="production"
```

### 3. Build Verification
```bash
# Install dependencies
npm install

# Type checking
npm run typecheck

# Build the application
npm run build

# Test production build locally
npm run start
```

## 🌐 Netlify Deployment

### Option 1: Automatic Deployment (Recommended)

1. **Connect Repository**
   - Go to [Netlify Dashboard](https://app.netlify.com)
   - Click "New site from Git"
   - Connect your repository

2. **Configure Build Settings**
   - Build command: `npm run build`
   - Publish directory: `dist/spa`
   - Node version: 18

3. **Set Environment Variables**
   - Go to Site settings > Environment variables
   - Add all required environment variables from the checklist above

4. **Deploy**
   - Netlify will automatically build and deploy your site
   - Your site will be available at `https://your-site-name.netlify.app`

### Option 2: Manual Deployment

1. **Build Locally**
   ```bash
   npm run build
   ```

2. **Deploy to Netlify**
   ```bash
   # Install Netlify CLI
   npm install -g netlify-cli

   # Login to Netlify
   netlify login

   # Deploy
   netlify deploy --prod --dir=dist/spa
   ```

## 🔧 Configuration Files

### netlify.toml
The project includes a complete Netlify configuration:
- SPA routing redirects
- API serverless functions
- Security headers
- Performance optimizations

### Database Schema
Use Prisma for database management:
```bash
# Generate Prisma client
npx prisma generate

# Apply database migrations
npx prisma migrate deploy

# Reset database (development only)
npx prisma migrate reset
```

## 📊 Monitoring & Maintenance

### Health Checks
- Monitor `/api/ping` endpoint
- Check database connectivity
- Verify authentication flow

### Performance
- Monitor Netlify Functions usage
- Database query optimization
- CDN cache effectiveness

### Security
- Regular JWT secret rotation
- Database access monitoring
- HTTPS enforcement

## 🔒 Security Considerations

1. **Database Security**
   - Use strong passwords
   - Enable SSL connections
   - Restrict database access by IP

2. **Application Security**
   - Keep dependencies updated
   - Regular security audits
   - Monitor for vulnerabilities

3. **Access Control**
   - Role-based permissions
   - Session management
   - API rate limiting

## 📝 Post-Deployment Steps

1. **Create Admin User**
   - Use the seed data or create manually
   - Default credentials: `admin@calexoptic.com` / `admin123`

2. **Configure User Roles**
   - Set up commercial, doctor, technician accounts
   - Assign appropriate permissions

3. **Import Initial Data**
   - Suppliers information
   - Insurance companies
   - System configurations

4. **Test Core Workflows**
   - Patient registration
   - Consultation process
   - Prescription generation
   - Insurance claims
   - Workshop operations

## 🆘 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify DATABASE_URL format
   - Check network connectivity
   - Ensure database is running

2. **Build Failures**
   - Check Node.js version (requires 18+)
   - Verify all dependencies are installed
   - Check TypeScript errors

3. **Authentication Issues**
   - Verify JWT_SECRET is set
   - Check token expiration settings
   - Validate user permissions

### Logs and Debugging
```bash
# View Netlify function logs
netlify functions:logs

# Check build logs
netlify build

# Local development
npm run dev
```

## 📞 Support

For technical support:
- Check the [documentation](https://www.builder.io/c/docs/projects)
- Review error logs
- Contact development team

---

**⚠️ Important Notes:**
- Always backup database before major updates
- Test in staging environment first
- Keep environment variables secure
- Monitor application performance post-deployment
