import React from "react";
import { Routes, Route } from "react-router-dom";

import Home from "./Home";
import Departments from "./Departments";
import DepartmentFaculty from "./DepartmentFaculty";
import FacultyDetail from "./FacultyDetail";
import Login from "./pages/auth/Login";
import AdminDashboard from "./pages/admin/AdminDashboard";
import FacultyDashboard from "./pages/faculty/FacultyDashboard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/departments" element={<Departments />} />
      <Route path="/departments/:deptId" element={<DepartmentFaculty />} />
      <Route path="/faculty-details/:facultyId" element={<FacultyDetail />} />

      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/faculty" element={<FacultyDashboard />} />
    </Routes>
  );
}

export default App;
