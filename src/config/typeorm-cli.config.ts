import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';

// Data source khusus untuk TypeORM CLI (migration:generate/run/revert).
// Terpisah dari database.module.ts karena CLI berjalan di luar Nest DI container.
const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [__dirname + '/../**/*.orm-entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  synchronize: false,
};

export const AppDataSource = new DataSource(dataSourceOptions);
export default AppDataSource;
