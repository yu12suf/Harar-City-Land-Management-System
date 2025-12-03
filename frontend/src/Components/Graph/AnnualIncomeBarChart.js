import React, { useEffect, useState } from "react";
import axiosInstance from "../../utils/axiosInstance";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  LabelList,
} from "recharts";

const months = [
  "Jan",
  "Feb",
  "March",
  "April",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sept",
  "Oct",
  "Nov",
  "Dec",
];

const sliderHeight = 80; // px

const AnnualIncomeBarChart = () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-based
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [data, setData] = useState(Array(12).fill({ total_income: 0 }));
  const [totalAnnualIncome, setTotalAnnualIncome] = useState(0);
  const [selected, setSelected] = useState(currentMonth);
  const [hoveredMonth, setHoveredMonth] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/statistics/annual-income/?year=${selectedYear}`)
      .then((res) => {
        const arr = Array(12).fill({ total_income: 0 });
        res.data.forEach((item, idx) => {
          arr[idx] = item;
        });
        setData(arr);
        const total = arr.reduce(
          (sum, item) => sum + (parseFloat(item.total_income) || 0),
          0
        );
        setTotalAnnualIncome(total);
        // Select current month if year is current, else January
        if (selectedYear === currentYear) setSelected(currentMonth);
        else setSelected(0);
      })
      .catch(() => {
        setData(Array(12).fill({ total_income: 0 }));
        setTotalAnnualIncome(0);
        setSelected(selectedYear === currentYear ? currentMonth : 0);
      });
  }, [selectedYear, currentYear, currentMonth]);

  // Handler for clicking before/after the year legend
  const handlePrevYear = () => setSelectedYear((y) => y - 1);
  const handleNextYear = () => setSelectedYear((y) => y + 1);

  // Helper to determine if a month is in the future
  const isFutureMonth = (idx) => {
    if (selectedYear > currentYear) return true;
    if (selectedYear < currentYear) return false;
    return idx > currentMonth;
  };

  // Helper to determine if a year is current
  const isCurrentYear = selectedYear === currentYear;

  // Helper to get year color
  const getYearColor = () => (isCurrentYear ? "#bb86fc" : "#fff");

  return (
    <div>
      {/* Slider Visualization */}
      <div
        style={{
          background: "rgb(24, 28, 47)",
          borderRadius: 16,
          padding: "32px 24px 24px 24px",
          margin: "0px auto 24px auto",
          maxWidth: 900,
          minWidth: 400,
          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
          position: "relative",
        }}
      >
        {/* Legend with clickable prev/next year */}
        <div
          style={{
            position: "absolute",
            right: 30,
            top: 10,
            color: getYearColor(),
            fontSize: 16,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          {/* Clickable area for previous year */}
          <span
            style={{
              display: "inline-block",
              width: 32,
              height: 8,
              background: "#888ca7",
              borderRadius: 4,
              marginRight: 6,
              cursor: "pointer",
            }}
            onClick={handlePrevYear}
            title={`Show ${selectedYear - 1}`}
          ></span>
          {/* Year label in the middle */}
          <span style={{ color: getYearColor(), fontWeight: 700 }}>
            {selectedYear}
          </span>
          {/* Clickable area for next year */}
          <span
            style={{
              display: "inline-block",
              width: 48,
              height: 8,
              background: "#b0b3c6",
              borderRadius: 4,
              marginRight: 6,
              cursor: "pointer",
            }}
            onClick={handleNextYear}
            title={`Show ${selectedYear + 1}`}
          ></span>
        </div>
        {/* Slider line */}
        <div
          style={{
            position: "relative",
            height: sliderHeight,
            margin: "40px 0 0 0",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: sliderHeight / 2 - 4,
              height: 8,
              background: "#aab",
              borderRadius: 4,
              zIndex: 1,
            }}
          />
          {/* Dots */}
          {data.map((item, idx) => {
            const left = `${(idx / 11) * 100}%`;
            const isSelected = selected === idx;
            const disabled = isFutureMonth(idx);
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left,
                  top: sliderHeight / 2 - 12,
                  zIndex: 2,
                  width: 0,
                }}
              >
                {/* Label above dot */}
                {isSelected && !disabled && (
                  <div
                    style={{
                      position: "absolute",
                      top: -38,
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "#8d7cfb",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: 16,
                      padding: "2px 16px",
                      borderRadius: 12,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {parseFloat(item.total_income).toLocaleString()} birr
                  </div>
                )}
                {/* Dot */}
                <div
                  onClick={() => !disabled && setSelected(idx)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: disabled
                      ? "#22242f"
                      : isSelected
                      ? "#fff"
                      : "#8d7cfb",
                    border:
                      isSelected && !disabled
                        ? "4px solid #8d7cfb"
                        : "4px solid #fff",
                    boxShadow:
                      isSelected && !disabled ? "0 0 0 4px #8d7cfb44" : "",
                    cursor: disabled ? "not-allowed" : "pointer",
                    margin: "0 auto",
                    transition: "all 0.2s",
                    opacity: disabled ? 0.5 : 1,
                  }}
                />
              </div>
            );
          })}
        </div>
        {/* Month labels */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 18,
            color: "#fff",
            fontWeight: 500,
            fontSize: 18,
            letterSpacing: 1,
          }}
        >
          {months.map((m, idx) => {
            const disabled = isFutureMonth(idx);
            return (
              <span
                key={m}
                style={{
                  color: disabled
                    ? "#888"
                    : hoveredMonth === idx
                    ? "#4a676c"
                    : "#fff",
                  fontWeight: selected === idx ? 700 : 500,
                  minWidth: 32,
                  textAlign: "center",
                  cursor: disabled ? "not-allowed" : "pointer",
                  opacity: disabled ? 0.5 : 1,
                }}
                onMouseEnter={() => setHoveredMonth(idx)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() => !disabled && setSelected(idx)}
              >
                {m}
              </span>
            );
          })}
        </div>
      </div>
      {/* Bar Chart Title and Total */}
      <div
        style={{
          textAlign: "center",
          fontWeight: 700,
          fontSize: "1.2rem",
          color: "#bb86fc",
          marginBottom: 18,
        }}
      >
        Total Annual Income: {totalAnnualIncome.toLocaleString()} ETB
      </div>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart
          data={data}
          margin={{ left: 40, right: 20, top: 20, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            angle={-35}
            textAnchor="end"
            height={60}
            tick={{ fill: "rgb(187, 134, 252)" }}
          />
          <YAxis
            tick={{ fill: "#fff", fontSize: 14 }}
            ticks={[100000, 500000, 1500000, 3000000]}
            domain={[0, 3000000]}
            tickMargin={24}
            tickFormatter={(value) => `${value / 1000}k`}
          />
          <Tooltip
            formatter={(value) => value.toLocaleString()}
            contentStyle={{
              background: "#4a676c",
              border: "none",
              borderRadius: 12,
              color: "#fff",
              fontWeight: 500,
              fontSize: 16,
              boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            }}
            labelStyle={{
              color: "#fff",
              fontWeight: 700,
              fontSize: 16,
            }}
            itemStyle={{
              color: "#fff",
              fontWeight: 500,
              fontSize: 16,
            }}
          />
          <Bar
            dataKey="total_income"
            fill="#4f7cff"
            activeBar={{ fill: "#4a676c" }}
          >
            <LabelList
              dataKey="total_income"
              position="top"
              formatter={(value) => value.toLocaleString()}
              style={{ fill: "#fff", fontWeight: 600, fontSize: 12 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AnnualIncomeBarChart;
