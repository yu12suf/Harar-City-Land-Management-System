import React from "react";
import ServiceOfEstatePieChart from "./ServiceOfEstatePieChart";
import ProofOfPossessionPieChart from "./ProofOfPossessionPieChart";
import AnnualIncomeBarChart from "./AnnualIncomeBarChart";
import "./Graph.css";

const Graph = () => {
  return (
    <div>
      {/* Annual Income Bar Chart at the top */}
      <AnnualIncomeBarChart />
      <div className="graph-container">
        {/* Render Graph1 */}
        <div className="graph-1">
          <h2>የይዞታዎች አገልግሎት በመቶኛ</h2>
          <ServiceOfEstatePieChart />
        </div>

        {/* Render Graph2 */}
        <div className="graph-2">
          <h2>የይዞታዎች ማረጋገጫ በመቶኛ</h2>
          <ProofOfPossessionPieChart />
        </div>
      </div>
    </div>
  );
};

export default Graph;
