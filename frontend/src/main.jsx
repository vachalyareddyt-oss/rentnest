import '@ant-design/v5-patch-for-react-19';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import App from './App.jsx';
import './styles/index.css';

const theme = {
  token: {
    colorPrimary: '#eab308',
    colorInfo: '#1c1917',
    colorLink: '#ca8a04',
    colorSuccess: '#16a34a',
    colorWarning: '#f59e0b',
    colorError: '#dc2626',
    colorBgLayout: '#fffdf7',
    borderRadius: 14,
    fontFamily: '"Inter", "Plus Jakarta Sans", system-ui, sans-serif',
  },
  components: {
    Button: {
      fontWeight: 700,
      primaryColor: '#1c1917',
      borderRadius: 12,
    },
    Table: {
      headerBg: '#fefce8',
      headerColor: '#1c1917',
    },
    Card: {
      borderRadiusLG: 18,
    },
  },
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider theme={theme}>
        <AntApp>
          <App />
        </AntApp>
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
