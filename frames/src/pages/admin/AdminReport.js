import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line
} from 'recharts';
import { Download, FileText, Search, Filter } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';

const MultiSelectDropdown = ({ options, selected, onChange, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleOption = (value) => {
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const selectedLabels = options.filter(o => selected.includes(o.value)).map(o => o.label);

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <div 
        className="form-input" 
        style={{ cursor: 'pointer', minHeight: '38px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px' }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px', flex: 1, overflow: 'hidden' }}>
          {selected.length === 0 ? (
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{placeholder}</span>
          ) : (
            selectedLabels.map((label, idx) => (
              <span key={idx} style={{ background: '#e2e8f0', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                {label}
                <span 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    const val = options.find(o => o.label === label)?.value;
                    if (val) toggleOption(val);
                  }} 
                  style={{ cursor: 'pointer', fontSize: '10px', fontWeight: 'bold' }}
                >
                  ✕
                </span>
              </span>
            ))
          )}
        </div>
        <span style={{ fontSize: '10px', color: '#94a3b8' }}>▼</span>
      </div>
      {isOpen && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1px solid #e2e8f0', borderRadius: '4px', zIndex: 50, maxHeight: '250px', overflowY: 'auto', marginTop: '4px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
          {options.map(opt => (
            <label 
              key={opt.value} 
              style={{ padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', background: selected.includes(opt.value) ? '#f8fafc' : 'transparent', fontSize: '0.85rem', margin: 0 }}
            >
              <input 
                type="checkbox" 
                checked={selected.includes(opt.value)} 
                onChange={() => toggleOption(opt.value)} 
                style={{ cursor: 'pointer', width: '14px', height: '14px' }} 
              />
              <span style={{ userSelect: 'none', color: '#334155' }}>{opt.label}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};


const AdminReport = () => {
  const [data, setData] = useState({
    activities: [],
    publications: [],
    patents: [],
    achievements: []
  });
  const [departments, setDepartments] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    department: [],
    faculty: [],
    category: [],
    fromDate: '',
    toDate: ''
  });

  const reportRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [actsRes, pubsRes, patsRes, achsRes, deptsRes, facRes] = await Promise.all([
          fetch("http://localhost:5000/api/admin/contributions/activity"),
          fetch("http://localhost:5000/api/admin/contributions/publication"),
          fetch("http://localhost:5000/api/admin/contributions/patent"),
          fetch("http://localhost:5000/api/admin/contributions/achievement"),
          fetch("http://localhost:5000/api/departments"),
          fetch("http://localhost:5000/api/faculty")
        ]);

        const activities = await actsRes.json();
        const publications = await pubsRes.json();
        const patents = await patsRes.json();
        const achievements = await achsRes.json();
        const depts = await deptsRes.json();
        const facs = await facRes.json();

        setData({
          activities: activities.map(item => ({ ...item, masterCategory: 'Activity' })),
          publications: publications.map(item => ({ ...item, masterCategory: 'Publication' })),
          patents: patents.map(item => ({ ...item, masterCategory: 'Patent' })),
          achievements: achievements.map(item => ({ ...item, masterCategory: 'Achievement' }))
        });

        setDepartments(depts);
        setFaculty(facs);

      } catch (error) {
        console.error("Error fetching report data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleArrayFilterChange = (name, valueArray) => {
    setFilters(prev => {
      const updatedFilters = { ...prev, [name]: valueArray };
      if (name === 'department') {
        // Clear faculty if departments change because options will change
        updatedFilters.faculty = [];
      }
      return updatedFilters;
    });
  };

  const handleClearFilters = () => {
    setFilters({
      department: [],
      faculty: [],
      category: [],
      fromDate: '',
      toDate: ''
    });
  };

  // Merge datasets
  const allContributions = [
    ...data.activities,
    ...data.publications,
    ...data.patents,
    ...data.achievements
  ];

  // Apply filters
  const filteredData = allContributions.filter(item => {
    // Category filter
    if (filters.category.length > 0 && !filters.category.includes(item.masterCategory)) return false;
    
    // Department filter
    if (filters.department.length > 0 && !filters.department.includes(item.department)) return false;

    // Faculty filter
    if (filters.faculty.length > 0 && !filters.faculty.includes(item.faculty_name)) return false;

    // Date filters (comparing YYYY-MM-DD against created_at)
    if (filters.fromDate && item.created_at) {
      if (new Date(item.created_at) < new Date(filters.fromDate)) return false;
    }
    if (filters.toDate && item.created_at) {
      if (new Date(item.created_at) > new Date(filters.toDate)) return false;
    }

    return true;
  });

  // Data aggregations for charts
  const categoryCounts = filteredData.reduce((acc, curr) => {
    acc[curr.masterCategory] = (acc[curr.masterCategory] || 0) + 1;
    return acc;
  }, {});
  
  const pieData = Object.keys(categoryCounts).map(key => ({
    name: key,
    value: categoryCounts[key]
  }));

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  const departmentCounts = filteredData.reduce((acc, curr) => {
    const dept = curr.department || 'Unknown';
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});

  const barData = Object.keys(departmentCounts).map(key => ({
    name: key,
    contributions: departmentCounts[key]
  }));

  const yearCounts = filteredData.reduce((acc, curr) => {
    const year = curr.year || 'Unknown';
    acc[year] = (acc[year] || 0) + 1;
    return acc;
  }, {});

  const lineData = Object.keys(yearCounts)
    .filter(y => y !== 'Unknown')
    .sort()
    .map(key => ({
      year: key,
      count: yearCounts[key]
    }));

  const exportExcel = () => {
    const exportData = filteredData.map(item => ({
      Category: item.masterCategory,
      Type: item.type_name,
      Title: item.title,
      Faculty: item.faculty_name,
      Department: item.department,
      Year: item.year,
      DateCreated: item.created_at,
      ApprovalStatus: item.approval_status
    }));
    
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Contributions");
    XLSX.writeFile(workbook, "Filter_Report.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.text("Contributions Report", 14, 15);

    const tableColumn = ["Category", "Type", "Title", "Faculty", "Department", "Year"];
    const tableRows = [];

    filteredData.forEach(item => {
      const rowData = [
        item.masterCategory,
        item.type_name,
        (item.title || 'N/A').substring(0, 30) + ((item.title && item.title.length > 30) ? '...' : ''),
        item.faculty_name,
        item.department,
        item.year
      ];
      tableRows.push(rowData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] }
    });

    const input = reportRef.current;
    
    // Slight delay to ensure React commits anything if requested
    setTimeout(() => {
        html2canvas(input, { scale: 2 }).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        
        doc.addPage();
        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        doc.text("Report Visualizations", 14, 15);
        doc.addImage(imgData, 'PNG', 0, 20, pdfWidth, pdfHeight);
        doc.save("Filter_Report.pdf");
      });
    }, 100);
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Report Data...</div>;
  }

  return (
    <div className="fade-in">
      <div className="content-header" style={{ marginBottom: '20px' }}>
        <h1 className="page-title">Analytics & Reports</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className="btn btn-secondary" 
            onClick={exportExcel}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <FileText size={16} /> Export Excel
          </button>
          <button 
            className="btn btn-primary" 
            onClick={exportPDF}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Download size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="card" style={{ padding: '20px', marginBottom: '20px', background: '#f8fafc' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={18} color="#64748b" />
            <span style={{ fontWeight: 'bold', color: '#334155' }}>Report Filters</span>
          </div>
          <button 
            type="button" 
            onClick={handleClearFilters}
            style={{ 
              background: 'none', border: 'none', color: '#ef4444', 
              fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px',
              textDecoration: 'underline'
            }}
          >
            Clear All Filters
          </button>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '5px' }}>Category</label>
            <MultiSelectDropdown 
              options={[
                { value: 'Activity', label: 'Activities' },
                { value: 'Publication', label: 'Publications' },
                { value: 'Patent', label: 'Patents' },
                { value: 'Achievement', label: 'Achievements' }
              ]} 
              selected={filters.category} 
              onChange={(val) => handleArrayFilterChange('category', val)} 
              placeholder="All Categories" 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '5px' }}>Department</label>
            <MultiSelectDropdown 
              options={departments.map(d => ({ value: d.dept_name, label: d.dept_name }))} 
              selected={filters.department} 
              onChange={(val) => handleArrayFilterChange('department', val)} 
              placeholder="All Departments" 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#64748b', marginBottom: '5px' }}>Faculty</label>
            <MultiSelectDropdown 
              options={faculty
                .filter(f => filters.department.length === 0 || filters.department.includes(f.department))
                .map(f => ({ value: f.name, label: f.name }))} 
              selected={filters.faculty} 
              onChange={(val) => handleArrayFilterChange('faculty', val)} 
              placeholder="All Faculty" 
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <label style={{ fontSize: '0.85rem', color: '#64748b' }}>From Date</label>
              {filters.fromDate && (
                <button type="button" onClick={() => setFilters(prev => ({ ...prev, fromDate: '' }))} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}>
                  Clear
                </button>
              )}
            </div>
            <input type="date" name="fromDate" value={filters.fromDate} onChange={handleFilterChange} className="form-input" style={{ width: '100%' }} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <label style={{ fontSize: '0.85rem', color: '#64748b' }}>To Date</label>
              {filters.toDate && (
                <button type="button" onClick={() => setFilters(prev => ({ ...prev, toDate: '' }))} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}>
                  Clear
                </button>
              )}
            </div>
            <input 
              type="date" 
              name="toDate" 
              value={filters.toDate} 
              onChange={handleFilterChange} 
              className="form-input" 
              style={{ width: '100%' }}
              min={filters.fromDate}
            />
          </div>
        </div>
      </div>

      {/* Snapshot / Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
        <div className="card" style={{ padding: '20px', textAlign: 'center', borderTop: '4px solid #3b82f6' }}>
          <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '10px' }}>Filtered Results</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827' }}>{filteredData.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Total Contributions</div>
        </div>
      </div>

      {/* Wrapping the charts area with a ref for PDF capture */}
      <div ref={reportRef} style={{ background: '#fff', padding: '10px' }}>
        
        {filteredData.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '50px', background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>
            No records match the current filters.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            
            {/* Pie Chart: Category Distribution */}
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1rem', color: '#334155', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
                Distribution by Category
              </h3>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Line Chart: Year-wise Progress */}
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1rem', color: '#334155', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
                Year-wise Progress
              </h3>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis allowDecimals={false} />
                    <RechartsTooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="#8884d8" activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Bar Chart: Department-wise Progress */}
            <div className="card" style={{ padding: '20px', gridColumn: '1 / -1' }}>
              <h3 style={{ fontSize: '1rem', color: '#334155', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
                Department-wise Progress
              </h3>
              <div style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <RechartsTooltip />
                    <Legend />
                    <Bar dataKey="contributions" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        )}
      </div>

    </div>
  );
};

export default AdminReport;
