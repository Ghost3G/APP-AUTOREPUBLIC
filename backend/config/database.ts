const databaseConfig = {
  connection: process.env.DB_CONNECTION || 'mysql',
  connections: {
    mysql: {
      client: 'mysql2',
      connection: {
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_DATABASE || 'auto_republic',
      },
      healthCheck: false,
      debug: false,
    },
    sqlite: {
      client: 'sqlite3',
      connection: {
        filename: require('path').join(__dirname, '..', 'tmp', 'db.sqlite3'),
      },
      useNullAsDefault: true,
      healthCheck: false,
      debug: false,
    },
  },
};

export default databaseConfig;
