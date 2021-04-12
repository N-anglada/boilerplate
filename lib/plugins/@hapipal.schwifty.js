'use strict';

const isTesting = process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'testing';

module.exports = {
    options: {
        migrateOnStart: true,
        migrationsDir: `${__dirname}/../migrations`,
        knex: {
            client: isTesting ? 'sqlite3' : 'mysql',
            useNullAsDefault: isTesting,
            connection: isTesting
                ? { filename: ':memory:' }
                : {
                    host: process.env.DB_HOST || '0.0.0.0',
                    user: process.env.DB_USER || 'root',
                    password: process.env.DB_PASSWORD || 'hapi',
                    database: process.env.DB_DATABASE || 'user',
                    port: process.env.DB_PORT || 3306
                }
        }
    }
};
