import '@ant-design/v5-patch-for-react-19';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import App from './App.jsx';
import './styles/index.css';

const theme = {
  token: {
    colorPrimary: '#0d9488',
    colorInfo: '#0f2942',
    colorLink: '#0d9488',
    colorSuccess: '#059669',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    borderRadius: 10,
    fontFamily: '"Inter", "Plus Jakarta Sans", system-ui, sans-serif',
  },
  components: {
    Button: {
      fontWeight: 600,
    },
    Table: {
      headerBg: '#f8fafc',
      headerColor: '#0f2942',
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
