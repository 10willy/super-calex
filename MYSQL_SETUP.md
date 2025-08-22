# MySQL Database Setup for CALEX'OPTIC with XAMPP

This guide will help you connect your CALEX'OPTIC application to MySQL database using XAMPP.

## 🚀 Quick Setup

### Prerequisites
1. **XAMPP installed** - Download from [https://www.apachefriends.org/](https://www.apachefriends.org/)
2. **XAMPP Control Panel running**
3. **MySQL service started in XAMPP**

### Step 1: Start XAMPP MySQL
1. Open **XAMPP Control Panel**
2. Click **Start** next to **MySQL**
3. Verify MySQL is running (green background)

### Step 2: Run Database Setup
```bash
# Option 1: Automatic setup (recommended)
node scripts/setup-mysql.js

# Option 2: Manual setup
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

### Step 3: Verify Connection
1. Start your development server: `npm run dev`
2. Check console for: `✅ MySQL Database connected successfully via XAMPP`
3. Visit: `http://localhost:5173/api/database/status` to check status

## 📊 Database Configuration

### Environment Variables (.env)
```env
# XAMPP MySQL Connection (default settings)
DATABASE_URL="mysql://root:@localhost:3306/calex_optic"

# If your XAMPP MySQL has a password:
# DATABASE_URL="mysql://root:your_password@localhost:3306/calex_optic"
```

### Database Details
- **Database Name**: `calex_optic`
- **Host**: `localhost:3306`
- **User**: `root`
- **Password**: *(empty by default in XAMPP)*
- **Charset**: `utf8mb4_unicode_ci`

## 🏗️ Database Schema

Your MySQL database will contain these tables:

### Core Tables
- **users** - System users (admin, doctors, staff)
- **patients** - Patient records
- **insurance_info** - Insurance information
- **consultations** - Medical consultations
- **prescriptions** - Optical prescriptions
- **exams** - Medical examinations
- **payments** - Payment records
- **prospects** - Commercial prospects
- **suppliers** - Lens suppliers
- **lens_orders** - Lens orders
- **insurance_claims** - Insurance claims

### Seed Data
The database will be initialized with:
- **7 default users** (admin, doctor, commercial, etc.)
- **3 sample suppliers** (Essilor, Zeiss, Hoya)
- **3 sample patients** for testing

## 🔧 Troubleshooting

### Connection Issues

**Error: Can't reach database server at localhost:3306**
```bash
# Solution:
1. Ensure XAMPP is running
2. Start MySQL service in XAMPP Control Panel
3. Check if port 3306 is available
4. Verify no firewall blocking the connection
```

**Error: Database "calex_optic" doesn't exist**
```bash
# Solution:
1. Run the setup script: node scripts/setup-mysql.js
2. Or manually create database in phpMyAdmin
3. Navigate to: http://localhost/phpmyadmin
4. Create database: calex_optic
```

**Error: Access denied for user 'root'**
```bash
# Solution:
1. Check if XAMPP MySQL has a password set
2. Update DATABASE_URL in .env file
3. Use: mysql://root:your_password@localhost:3306/calex_optic
```

### Migration Issues

**Error: Migration failed**
```bash
# Solution:
npx prisma migrate reset
npx prisma migrate dev --name init
```

**Error: Prisma client not generated**
```bash
# Solution:
npx prisma generate
```

## 📱 Using phpMyAdmin

Access phpMyAdmin at: `http://localhost/phpmyadmin`

1. **View Data**: Navigate to `calex_optic` database
2. **Browse Tables**: Click on any table to see data
3. **Run Queries**: Use SQL tab for custom queries
4. **Backup**: Export database for backups

## 🔄 Database Operations

### Reset Database
```bash
node scripts/setup-mysql.js
# Or programmatically:
# Visit: http://localhost:5173/api/database/reset
```

### Backup Database
```bash
# Using mysqldump (if available)
mysqldump -u root -p calex_optic > backup.sql

# Using phpMyAdmin
# Go to Export tab in phpMyAdmin
```

### Restore Database
```bash
# Using mysql command
mysql -u root -p calex_optic < backup.sql

# Using phpMyAdmin
# Go to Import tab in phpMyAdmin
```

## 📈 Performance Tips

### For Large Datasets
1. **Indexes**: Already optimized in Prisma schema
2. **Connection Pool**: Configured automatically
3. **Query Optimization**: Use Prisma's built-in optimizations

### Memory Settings (my.cnf)
```ini
[mysql]
max_connections = 100
innodb_buffer_pool_size = 128M
query_cache_size = 32M
```

## 🔐 Security Considerations

### Production Setup
1. **Change root password** in XAMPP
2. **Create dedicated user** for the application
3. **Enable SSL** for encrypted connections
4. **Backup regularly**

### Database User Setup
```sql
-- Create dedicated user (optional)
CREATE USER 'calex_user'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON calex_optic.* TO 'calex_user'@'localhost';
FLUSH PRIVILEGES;
```

## 📞 Support

If you encounter issues:

1. **Check XAMPP Status**: Ensure MySQL is green in Control Panel
2. **View Logs**: Check XAMPP/mysql/data/mysql_error.log
3. **Test Connection**: Use phpMyAdmin to verify MySQL works
4. **Console Logs**: Check browser console and server logs

## ✅ Success Indicators

You'll know everything is working when you see:

1. ✅ **Console Message**: "MySQL Database connected successfully via XAMPP"
2. ✅ **Database Status**: API endpoint returns connected: true
3. ✅ **Data Persistence**: Created data appears after server restart
4. ✅ **phpMyAdmin**: Can see calex_optic database with data

---

**🎉 Congratulations!** Your CALEX'OPTIC application is now perfectly connected to MySQL via XAMPP. All data will be automatically saved to your local MySQL database.
