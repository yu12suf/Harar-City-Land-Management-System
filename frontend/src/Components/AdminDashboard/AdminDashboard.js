import React, { useEffect, useState } from "react";
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Avatar,
  CircularProgress,
  Alert,
  Chip,
  LinearProgress,
  Divider,
} from "@mui/material";
import FolderIcon from "@mui/icons-material/Folder";
import PeopleIcon from "@mui/icons-material/People";
import AssessmentIcon from "@mui/icons-material/Assessment";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import CropSquareIcon from "@mui/icons-material/CropSquare";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import SavingsIcon from "@mui/icons-material/Savings";
import axiosInstance from "../../utils/axiosInstance";
import "./AdminDashboard.css";

const generalMetrics = [
  {
    label: "Total Records",
    icon: <FolderIcon fontSize="large" />,
    color: "#84FFFF",
    key: "totalRecords",
    description: "Count of all stored records/files",
  },
  {
    label: "Registered Users",
    icon: <PeopleIcon fontSize="large" />,
    color: "#69F0AE",
    key: "registeredUsers",
    description: "Total number of users",
  },
  {
    label: "Files Uploaded",
    icon: <CloudUploadIcon fontSize="large" />,
    color: "#FF8A80",
    key: "filesUploaded",
    description: "Total uploaded files this month",
  },
  {
    label: "Total Registered Space Size",
    icon: <CropSquareIcon fontSize="large" />,
    color: "#00C853",
    key: "totalSpaceSizeHectare",
    description: "Total registered space size (hectare)",
    isHectare: true,
  },
  {
    label: "Recently Active Users",
    icon: <VerifiedUserIcon fontSize="large" />,
    color: "#EA80FC",
    key: "recentActiveUsers",
    description: "Users who logged in in the past 7 days",
  },
];

const incomeMetrics = [
  {
    label: "Today's Income",
    icon: <AttachMoneyIcon fontSize="large" />,
    color: "#1976d2",
    key: "incomeToday",
    description: "Total income gained today",
    isCurrency: true,
    trend: "up",
    percentage: "+12.5%",
    period: "Today",
  },
  {
    label: "This Week's Income",
    icon: <MonetizationOnIcon fontSize="large" />,
    color: "#2e7d32",
    key: "incomeThisWeek",
    description: "Total income gained in the last 7 days",
    isCurrency: true,
    trend: "up",
    percentage: "+8.3%",
    period: "This Week",
  },
  {
    label: "This Month's Income",
    icon: <AccountBalanceWalletIcon fontSize="large" />,
    color: "#ed6c02",
    key: "incomeThisMonth",
    description: "Total income gained this month",
    isCurrency: true,
    trend: "up",
    percentage: "+15.2%",
    period: "This Month",
  },
  {
    label: "This Year's Income",
    icon: <SavingsIcon fontSize="large" />,
    color: "#9c27b0",
    key: "incomeThisYear",
    description: "Total income gained this year",
    isCurrency: true,
    trend: "up",
    percentage: "+22.1%",
    period: "This Year",
  },
];

// Income X-Y Line Graph Component
const IncomeLineGraph = ({ data }) => {
  const chartData = [
    { period: "Today", value: data?.incomeToday || 0, color: "#1976d2" },
    { period: "This Week", value: data?.incomeThisWeek || 0, color: "#2e7d32" },
    {
      period: "This Month",
      value: data?.incomeThisMonth || 0,
      color: "#ed6c02",
    },
    { period: "This Year", value: data?.incomeThisYear || 0, color: "#9c27b0" },
  ];

  const maxValue = Math.max(...chartData.map((item) => item.value));
  const chartHeight = 200;
  const chartWidth = 400;
  const padding = 40;
  const graphWidth = chartWidth - padding * 2;
  const graphHeight = chartHeight - padding * 2;

  // Generate SVG path for the line
  const generatePath = () => {
    if (maxValue === 0) return "";

    const points = chartData.map((item, index) => {
      const x = padding + (index / (chartData.length - 1)) * graphWidth;
      const y = padding + graphHeight - (item.value / maxValue) * graphHeight;
      return `${x},${y}`;
    });

    return `M ${points.join(" L ")}`;
  };

  // Generate grid lines
  const generateGridLines = () => {
    const lines = [];
    const gridLines = 4;

    for (let i = 1; i < gridLines; i++) {
      const y = padding + (i / gridLines) * graphHeight;
      lines.push(
        <line
          key={`grid-${i}`}
          x1={padding}
          y1={y}
          x2={chartWidth - padding}
          y2={y}
          stroke="rgba(224, 224, 224, 0.3)"
          strokeWidth="1"
          strokeDasharray="2,2"
          style={{ cursor: "default" }}
        />
      );
    }

    return lines;
  };

  // Generate Y-axis labels
  const generateYAxisLabels = () => {
    const labels = [];
    const labelCount = 4;

    for (let i = 0; i <= labelCount; i++) {
      const y = padding + (i / labelCount) * graphHeight;
      const value = maxValue - (i / labelCount) * maxValue;
      const formattedValue = Number(value).toLocaleString("en-US", {
        style: "currency",
        currency: "ETB",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });

      labels.push(
        <text
          key={`y-label-${i}`}
          x={padding - 10}
          y={y + 4}
          textAnchor="end"
          fontSize="10"
          fill="#e0e0e0"
          fontFamily="Poppins, sans-serif"
          style={{ cursor: "default" }}
        >
          {formattedValue}
        </text>
      );
    }

    return labels;
  };

  // Generate X-axis labels
  const generateXAxisLabels = () => {
    return chartData.map((item, index) => {
      const x = padding + (index / (chartData.length - 1)) * graphWidth;

      return (
        <text
          key={`x-label-${index}`}
          x={x}
          y={chartHeight - 10}
          textAnchor="middle"
          fontSize="10"
          fill="#e0e0e0"
          fontFamily="Poppins, sans-serif"
          style={{ cursor: "default" }}
        >
          {item.period}
        </text>
      );
    });
  };

  // Generate data points
  const generateDataPoints = () => {
    return chartData.map((item, index) => {
      const x = padding + (index / (chartData.length - 1)) * graphWidth;
      const y = padding + graphHeight - (item.value / maxValue) * graphHeight;

      return (
        <circle
          key={`point-${index}`}
          cx={x}
          cy={y}
          r="4"
          fill={item.color}
          stroke="#ffffff"
          strokeWidth="2"
          className="data-point"
          style={{ cursor: "default" }}
        />
      );
    });
  };

  return (
    <Card
      sx={{
        borderRadius: 2,
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
        background: "linear-gradient(135deg, #2c3249 0%, #3a414e 100%)",
        fontFamily: "Poppins, sans-serif",
        minHeight: 300,
        color: "#e0e0e0",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        transition: "none",
      }}
      className="gov-income-chart"
    >
      <CardContent sx={{ p: 3 }}>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            mb: 3,
            color: "#ffffff",
            textAlign: "center",
            fontFamily: "Poppins, sans-serif",
            fontSize: "1.5rem",
            cursor: "default",
          }}
        >
          Income Trends Overview
        </Typography>

        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            mb: 3,
            cursor: "default",
          }}
        >
          <svg
            width={chartWidth}
            height={chartHeight}
            style={{ maxWidth: "100%", height: "auto", cursor: "default" }}
          >
            {/* Grid lines */}
            {generateGridLines()}

            {/* Y-axis */}
            <line
              x1={padding}
              y1={padding}
              x2={padding}
              y2={chartHeight - padding}
              stroke="#e0e0e0"
              strokeWidth="2"
              style={{ cursor: "default" }}
            />

            {/* X-axis */}
            <line
              x1={padding}
              y1={chartHeight - padding}
              x2={chartWidth - padding}
              y2={chartHeight - padding}
              stroke="#e0e0e0"
              strokeWidth="2"
              style={{ cursor: "default" }}
            />

            {/* Y-axis labels */}
            {generateYAxisLabels()}

            {/* X-axis labels */}
            {generateXAxisLabels()}

            {/* Line path */}
            <path
              d={generatePath()}
              stroke="#1976d2"
              strokeWidth="3"
              fill="none"
              className="trend-line"
              style={{ cursor: "default" }}
            />

            {/* Data points */}
            {generateDataPoints()}

            {/* Gradient area under the line */}
            <defs>
              <linearGradient
                id="areaGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#1976d2" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#1976d2" stopOpacity="0.1" />
              </linearGradient>
            </defs>

            {/* Area under the line */}
            <path
              d={`${generatePath()} L ${chartWidth - padding},${
                chartHeight - padding
              } L ${padding},${chartHeight - padding} Z`}
              fill="url(#areaGradient)"
              className="area-fill"
              style={{ cursor: "default" }}
            />
          </svg>
        </Box>

        {/* Chart Legend */}
        <Box
          sx={{
            mt: 3,
            display: "flex",
            justifyContent: "center",
            gap: 2,
            flexWrap: "wrap",
            cursor: "default",
          }}
        >
          {chartData.map((item, index) => (
            <Box
              key={index}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                padding: "6px 12px",
                borderRadius: "6px",
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                transition: "none",
                cursor: "inherit",
              }}
              className="legend-item"
            >
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  backgroundColor: item.color,
                  borderRadius: "50%",
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  color: "#e0e0e0",
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  fontFamily: "Poppins, sans-serif",
                }}
              >
                {item.period}:{" "}
                {Number(item.value).toLocaleString("en-US", {
                  style: "currency",
                  currency: "ETB",
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Summary Statistics */}
        <Box
          sx={{
            mt: 3,
            p: 3,
            backgroundColor: "rgba(255, 255, 255, 0.1)",
            borderRadius: 3,
            border: "1px solid rgba(255, 255, 255, 0.2)",
            cursor: "default",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: "#ffffff",
              fontWeight: 700,
              mb: 1,
              fontFamily: "Poppins, sans-serif",
              fontSize: "0.875rem",
            }}
          >
            📊 Summary:
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "#e0e0e0",
              fontSize: "1rem",
              fontFamily: "Poppins, sans-serif",
              fontWeight: 600,
            }}
          >
            Total Income:{" "}
            {chartData
              .reduce((sum, item) => sum + item.value, 0)
              .toLocaleString("en-US", {
                style: "currency",
                currency: "ETB",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("AdminDashboard: Fetching dashboard metrics...");
    axiosInstance
      .get("http://localhost:8000/api/dashboard-metrics/")
      .then((response) => {
        console.log("AdminDashboard: Received data:", response.data);
        setData(response.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("AdminDashboard: Error fetching metrics:", err);
        setError(
          err.response?.data?.error ||
            err.message ||
            "Failed to load dashboard metrics"
        );
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{
          fontFamily: "Poppins, sans-serif",
          backgroundColor: "#1e2439",
          color: "#e0e0e0",
        }}
      >
        <CircularProgress sx={{ color: "#69F0AE" }} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading dashboard data...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{ fontFamily: "Poppins, sans-serif", backgroundColor: "#1e2439" }}
      >
        <Alert
          severity="error"
          sx={{
            fontFamily: "Poppins, sans-serif",
            backgroundColor: "#dc3545",
            color: "#ffffff",
          }}
        >
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: 3,
        minHeight: "100vh",
        fontFamily: "Poppins, sans-serif",
        color: "#e0e0e0",
        background: "linear-gradient(135deg, #1e2439 0%, #2c3249 100%)",
      }}
    >
      <Typography
        variant="h4"
        sx={{
          fontWeight: 700,
          mb: 3,
          color: "#fff",
          textAlign: "center",
          background: "linear-gradient(45deg, #69F0AE, #00E676)",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          textShadow: "0 2px 4px rgba(0,0,0,0.3)",
        }}
      >
        Admin Dashboard
      </Typography>

      <Typography
        variant="h5"
        sx={{
          fontWeight: 700,
          mb: 3,
          color: "#fff",
          display: "flex",
          alignItems: "center",
          gap: 1,
        }}
      >
        📊 General Statistics
      </Typography>

      <Grid
        container
        spacing={3}
        justifyContent="flex-start"
        className="dashboard-stats"
      >
        {generalMetrics.map((metric) => (
          <Grid item xs={12} sm={6} md={4} lg={2.4} key={metric.key}>
            <Card
              sx={{
                borderRadius: 4,
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                "&:hover": {
                  transform: "translateY(-8px) scale(1.02)",
                  boxShadow: "0 16px 48px rgba(0, 0, 0, 0.4)",
                },
                background: "linear-gradient(135deg, #2c3249 0%, #3a414e 100%)",
                fontFamily: "Poppins, sans-serif",
                minHeight: 180,
                color: "#e0e0e0",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                backdropFilter: "blur(10px)",
              }}
              className="stat-card"
            >
              <CardContent sx={{ fontFamily: "Poppins, sans-serif", p: 3 }}>
                <Box display="flex" alignItems="center" mb={2}>
                  <Avatar
                    sx={{
                      background: `linear-gradient(135deg, ${metric.color} 0%, ${metric.color}80 100%)`,
                      mr: 2,
                      width: 56,
                      height: 56,
                      fontFamily: "Poppins, sans-serif",
                      boxShadow: `0 4px 16px ${metric.color}40`,
                    }}
                  >
                    {metric.icon}
                  </Avatar>
                  <Typography
                    variant="h6"
                    color="#ffffff"
                    sx={{
                      fontFamily: "Poppins, sans-serif",
                      fontWeight: 600,
                      fontSize: "1rem",
                    }}
                  >
                    {metric.label}
                  </Typography>
                </Box>
                <Typography
                  variant="h4"
                  fontWeight="bold"
                  color={metric.color}
                  sx={{
                    mb: 1,
                    fontFamily: "Poppins, sans-serif",
                    textShadow: `0 2px 4px ${metric.color}40`,
                    fontSize: "2rem",
                  }}
                >
                  {metric.isCurrency
                    ? data[metric.key] == null
                      ? "--"
                      : Number(data[metric.key]).toLocaleString("en-US", {
                          style: "currency",
                          currency: "ETB",
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                    : metric.isHectare
                    ? data[metric.key] == null
                      ? "--"
                      : `${Number(data[metric.key]).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })} ha`
                    : data[metric.key] ?? "--"}
                </Typography>
                <Typography
                  variant="body2"
                  color="#b0b0b0"
                  sx={{
                    fontFamily: "Poppins, sans-serif",
                    fontSize: "0.875rem",
                    lineHeight: 1.4,
                  }}
                >
                  {metric.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box sx={{ mt: 6, mb: 4 }}>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            mb: 3,
            color: "#fff",
            display: "flex",
            alignItems: "center",
            gap: 1,
            textAlign: "center",
            justifyContent: "center",
          }}
        >
          💰 Income Statistics
        </Typography>

        {/* Income Bar Chart */}
        <Grid container spacing={3} justifyContent="center" sx={{ mb: 4 }}>
          <Grid item xs={12} md={8}>
            <IncomeLineGraph data={data} />
          </Grid>
        </Grid>

        {/* Income Cards */}
        <Grid
          container
          spacing={3}
          justifyContent="center"
          className="dashboard-stats"
        >
          {incomeMetrics.map((metric, index) => (
            <Grid item xs={12} sm={6} md={3} key={metric.key}>
              <Card
                sx={{
                  borderRadius: 2,
                  boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 8px 30px rgba(0, 0, 0, 0.25)",
                  },
                  background: "#ffffff",
                  fontFamily: "Poppins, sans-serif",
                  minHeight: 220,
                  color: "#333333",
                  border: "1px solid #e0e0e0",
                  position: "relative",
                  overflow: "hidden",
                }}
                className="gov-income-card"
              >
                <CardContent
                  sx={{
                    fontFamily: "Poppins, sans-serif",
                    p: 3,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  {/* Header Section */}
                  <Box>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      mb={2}
                    >
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar
                          sx={{
                            background: metric.color,
                            width: 50,
                            height: 50,
                            fontFamily: "Poppins, sans-serif",
                            boxShadow: `0 2px 8px ${metric.color}40`,
                          }}
                        >
                          {metric.icon}
                        </Avatar>
                        <Box>
                          <Typography
                            variant="h6"
                            color="#333333"
                            sx={{
                              fontFamily: "Poppins, sans-serif",
                              fontWeight: 600,
                              fontSize: "1rem",
                              lineHeight: 1.2,
                            }}
                          >
                            {metric.label}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="#666666"
                            sx={{
                              fontFamily: "Poppins, sans-serif",
                              fontSize: "0.75rem",
                              fontWeight: 500,
                            }}
                          >
                            {metric.period}
                          </Typography>
                        </Box>
                      </Box>
                      <Chip
                        icon={
                          metric.trend === "up" ? (
                            <TrendingUpIcon />
                          ) : (
                            <TrendingDownIcon />
                          )
                        }
                        label={metric.percentage}
                        sx={{
                          background:
                            metric.trend === "up" ? "#e8f5e8" : "#ffebee",
                          color: metric.trend === "up" ? "#2e7d32" : "#d32f2f",
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          height: 24,
                          "& .MuiChip-icon": {
                            fontSize: "1rem",
                          },
                        }}
                        size="small"
                      />
                    </Box>

                    <Divider sx={{ my: 2, borderColor: "#e0e0e0" }} />

                    {/* Amount Section */}
                    <Box mb={2}>
                      <Typography
                        variant="h4"
                        fontWeight="bold"
                        color="#333333"
                        sx={{
                          fontFamily: "Poppins, sans-serif",
                          fontSize: "1.75rem",
                          lineHeight: 1.2,
                          mb: 0.5,
                        }}
                      >
                        {metric.isCurrency
                          ? data[metric.key] == null
                            ? "--"
                            : Number(data[metric.key]).toLocaleString("en-US", {
                                style: "currency",
                                currency: "ETB",
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                          : data[metric.key] ?? "--"}
                      </Typography>

                      <Typography
                        variant="body2"
                        color="#666666"
                        sx={{
                          fontFamily: "Poppins, sans-serif",
                          fontSize: "0.875rem",
                          lineHeight: 1.4,
                        }}
                      >
                        {metric.description}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Progress Section */}
                  <Box>
                    <Box
                      display="flex"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1}
                    >
                      <Typography
                        variant="body2"
                        color="#666666"
                        sx={{
                          fontFamily: "Poppins, sans-serif",
                          fontSize: "0.75rem",
                          fontWeight: 500,
                        }}
                      >
                        Performance
                      </Typography>
                      <Typography
                        variant="body2"
                        color={metric.trend === "up" ? "#2e7d32" : "#d32f2f"}
                        sx={{
                          fontFamily: "Poppins, sans-serif",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                        }}
                      >
                        {metric.percentage}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={70 + index * 10}
                      sx={{
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: "#f5f5f5",
                        "& .MuiLinearProgress-bar": {
                          background: metric.color,
                          borderRadius: 2,
                        },
                      }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default AdminDashboard;
