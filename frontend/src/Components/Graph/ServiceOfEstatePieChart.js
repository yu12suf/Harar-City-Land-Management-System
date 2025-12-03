import React, { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import axiosInstance from "../../utils/axiosInstance";

// Custom Legend Renderer for 3 columns
const CustomLegend = (props) => {
  const { payload } = props;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "8px 8px",
        marginTop: "18px",
        fontSize: "14px",
        fontWeight: "500",
        // Changed text color to a lighter shade for better visibility on dark background
        color: "#f0f0f0",
        justifyItems: "start",
      }}
    >
      {payload.map((entry, index) => (
        <div
          key={`legend-item-${index}`}
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
        >
          <span
            style={{
              display: "inline-block",
              width: 14,
              height: 14,
              backgroundColor: entry.color,
              borderRadius: "3px",
              marginRight: 4,
              border: "1px solid #ddd",
            }}
          />
          {entry.value}
        </div>
      ))}
    </div>
  );
};

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#AA46BE",
  "#EA5455",
  "#FFD460",
  "#2D4059",
  "#6A2C70",
  "#4E944F",
  "#FF6B6B",
];

const validServices = [
  "ለመኖሪያ",
  "ለንግድ",
  "የመንግስት",
  "የሐይማኖት ተቋም",
  "ኢንቨስትመንት",
  "የቀበሌ",
  "የኪይ ቤቶች",
  "ኮንዶሚኒየም",
  "መንገድ",
  "የማህበር",
  "ሌሎች",
];

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return percent > 0 ? (
    <text
      x={x}
      y={y}
      fill="black"
      textAnchor="middle"
      dominantBaseline="central"
      style={{ fontSize: "14px", fontWeight: "bold" }}
    >
      {(percent * 100).toFixed(1)}%
    </text>
  ) : null;
};

const ServiceOfEstatePieChart = () => {
  const [chartData, setChartData] = useState([]);
  const [error, setError] = useState(null); // State for error message

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const response = await axiosInstance.get(
          "/statistics/service-of-estate"
        );
        const stats = response.data;
        const filtered = stats.filter((item) =>
          validServices.includes(item.ServiceOfEstate)
        );
        const formatted = filtered.map((item) => ({
          name: item.ServiceOfEstate,
          value: item.count,
        }));
        setChartData(formatted);
        setError(null); // Clear any previous errors
      } catch (error) {
        console.error("Error fetching Service of Estate chart data:", error);
        setError(
          "Failed to load Service of Estate data. Please check the backend."
        ); // Set user-friendly error
        setChartData([]); // Clear chart data on error
      }
    };

    fetchChartData();
  }, []);

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  if (error) {
    return (
      <div style={{ color: "red", textAlign: "center", padding: "20px" }}>
        {error}
      </div>
    );
  }

  if (chartData.length === 0 && !error) {
    return (
      <div style={{ textAlign: "center", padding: "20px" }}>
        No data available for Service of Estate chart.
      </div>
    );
  }

  return (
    <PieChart width={500} height={400}>
      <Pie
        data={chartData}
        cx="36%"
        cy="50%"
        labelLine={false}
        label={renderCustomizedLabel}
        outerRadius={150}
        fill="#8884d8"
        dataKey="value"
      >
        {chartData.map((_, index) => (
          <Cell
            key={`cell-${index}`}
            fill={COLORS[index % COLORS.length]}
            style={{ cursor: "pointer" }}
          />
        ))}
      </Pie>
      <Tooltip
        formatter={(value) =>
          `${((value / total) * 100).toFixed(1)}% (${value})`
        }
        contentStyle={{
          backgroundColor: "#ffffff",
          borderRadius: "8px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
          fontSize: "14px",
          fontWeight: "500",
        }}
      />
      <Legend content={<CustomLegend />} />
    </PieChart>
  );
};

export default ServiceOfEstatePieChart;
