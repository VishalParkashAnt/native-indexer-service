
import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3146', 10),
  projectName: process.env.PROJECT_NAME,
  
  blockchain: {
    httpHost: process.env.NATIVE_TENDERMINT_HTTP_HOST,
    wsUrl: process.env.NATIVE_TENDERMINT_NODE_WS_URL,
    evmHost: process.env.NATIVE_SWAGGER_HTTP_HOST,
    addressPrefix: process.env.ADDRESS_PREFIX,
    symbol: process.env.TOKEN_SYMBOL,
    currency: process.env.TOKEN_CURRENCY,
    initialSupply: parseFloat(process.env.INITIAL_SUPPLY || '0'),
  },
  
  database: {
    url: process.env.DATABASE_URL,
  },
  
  redis: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  
  rabbitmq: {
    url: process.env.RABITMQ_URL,
  },
  
  coinMarketCap: {
    apiPath: process.env.COIN_MARKET_API_PATH,
    apiKey: process.env.COIN_MARKET_API_KEY,
  },
  
  security: {
    secretKey: process.env.SECRET_KEY,
    saltValue: parseInt(process.env.SALT_VALUE || '10', 10),
  },
  
  cache: {
    ttlTimeRewards: parseInt(process.env.TTL_TIME_FOR_REWARDS || '1', 10),
  }
};
