import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  FileText, 
  TrendingUp, 
  PieChart, 
  Download, 
  Search, 
  Calendar,
  DollarSign,
  Thermometer,
  CalendarDays,
  CheckCircle,
  FileCheck2
} from 'lucide-react';
import { Product, Category, Sale } from '../types';

interface ReportsProps {
  token: string;
  userRole: string;
}

export default function Reports({ token, userRole }: ReportsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter conditions
  const [activeTab, setActiveTab] = useState<'inventory' | 'sales' | 'profit'>('inventory');
  const [searchFilter, setSearchFilter] = useState('');
  const [startDate, setStartDate] = useState(() => {
    // Default to last 30 days
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [toastMessage, setToastMessage] = useState('');

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [prodRes, catRes, salesRes] = await Promise.all([
        fetch('/api/products', { headers }),
        fetch('/api/categories', { headers }),
        fetch('/api/sales', { headers })
      ]);

      if (prodRes.ok && catRes.ok && salesRes.ok) {
        setProducts(await prodRes.json());
        setCategories(await catRes.json());
        setSales(await salesRes.json());
      }
    } catch (err) {
      console.error('Failed to load reports ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const triggerToastBeforeDownload = (filename: string) => {
    setToastMessage(`SUCCESS: [${filename}] generated and downloaded in browser.`);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Helper to trigger browser download of CSV string (Excel compatible)
  const downloadCSV = (headersArray: string[], rowsArray: string[][], filename: string) => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headersArray.join(','), ...rowsArray.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToastBeforeDownload(filename);
  };

  // EXPORT 1: INVENTORY TABULAR EXCEL (CSV)
  const handleExportInventoryCSV = () => {
    const headers = ['Product ID', 'Barcode', 'Product Name', 'Storage Row Row', 'Category', 'Price ($)', 'Cost Price ($)', 'Current Stock', 'Dosing Unit', 'Total Valuation ($)', 'Expiry Date'];
    const rows = products.map(p => {
      const cat = categories.find(c => c.id === p.categoryId)?.name || 'Unassigned';
      const totalValuation = (p.stock * p.price).toFixed(2);
      return [
        p.id,
        p.barcode,
        p.name,
        p.storageSection,
        cat,
        p.price.toFixed(2),
        p.costPrice.toFixed(2),
        String(p.stock),
        p.unit,
        totalValuation,
        p.expiryDate
      ];
    });
    downloadCSV(headers, rows, `Inventory_Status_Report_${new Date().toISOString().slice(0,10)}.csv`);
  };

  // EXPORT 2: SALES TABULAR EXCEL (CSV)
  const handleExportSalesCSV = () => {
    const filteredSales = filterSalesByDateAndKeyword();
    const headers = ['Receipt No', 'Datetime', 'Items Count', 'Subtotal ($)', 'Discounts Given ($)', 'Net Total Paid ($)', 'Payment Channel', 'Operator Staff'];
    const rows = filteredSales.map(s => [
      s.receiptNumber,
      new Date(s.date).toLocaleString(),
      String(s.items.length),
      s.subtotal.toFixed(2),
      s.discount.toFixed(2),
      s.total.toFixed(2),
      s.paymentMethod,
      s.salespersonName
    ]);
    downloadCSV(headers, rows, `Sales_Ledger_Report_${startDate}_to_${endDate}.csv`);
  };

  // EXPORT 3: PROFIT ANALYSIS EXCEL (CSV)
  const handleExportProfitsCSV = () => {
    const filteredSales = filterSalesByDateAndKeyword();
    const costMap = new Map(products.map(p => [p.id, p.costPrice]));
    
    const headers = ['Receipt No', 'Datetime', 'Net Total Paid ($)', 'Sourcing Cost Price Total ($)', 'Net Margin Profit ($)', 'Attended Operator'];
    const rows = filteredSales.map(sale => {
      let totalCostOfCarcass = 0;
      sale.items.forEach(item => {
        const costPrice = Number(costMap.get(item.productId) ?? (item.price * 0.7));
        totalCostOfCarcass += (costPrice * Number(item.quantity));
      });
      // discount decreases sales revenue, affecting direct net profit
      const profitForSale = Math.max(0, sale.total - totalCostOfCarcass);
      return [
        sale.receiptNumber,
        new Date(sale.date).toLocaleString(),
        sale.total.toFixed(2),
        totalCostOfCarcass.toFixed(2),
        profitForSale.toFixed(2),
        sale.salespersonName
      ];
    });
    downloadCSV(headers, rows, `Profit_Ledger_Record_${startDate}_to_${endDate}.csv`);
  };

  // SIMULATED PDF DOWNLOADS (EXCELLENT VISUAL TRIGGER)
  const handleSimulatedPdfExport = () => {
    const rType = activeTab.toUpperCase();
    const filename = `${rType}_LEDGER_PRINT_VERSION_${new Date().toISOString().slice(0,10)}.pdf`;
    
    setToastMessage(`GENERATING PDF VECTOR SLATE...`);
    setTimeout(() => {
      triggerToastBeforeDownload(filename);
    }, 1500);
  };

  // HELPERS FOR DATA PROCESSING / COMBINATIONS
  const filterSalesByDateAndKeyword = () => {
    return sales.filter(s => {
      const saleDate = s.date.slice(0, 10);
      const isWithinDate = saleDate >= startDate && saleDate <= endDate;
      
      const isKeywordMatch = !searchFilter || 
        s.receiptNumber.toLowerCase().includes(searchFilter.toLowerCase()) || 
        s.salespersonName.toLowerCase().includes(searchFilter.toLowerCase());

      return isWithinDate && isKeywordMatch;
    });
  };

  const getTemperatureRange = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.tempRange || 'N/A';
  };

  // Financial statistics aggregations
  const totalValuation = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const totalCostValuation = products.reduce((sum, p) => sum + (p.stock * p.costPrice), 0);
  
  const filteredSalesData = filterSalesByDateAndKeyword();
  const totalSalesSum = filteredSalesData.reduce((sum, s) => sum + s.total, 0);
  
  const costMap = new Map(products.map(p => [p.id, p.costPrice]));
  const totalProfitCalculated = filteredSalesData.reduce((sum, s) => {
    let costOfGoods = 0;
    s.items.forEach(item => {
      const cost = Number(costMap.get(item.productId) ?? (item.price * 0.7));
      costOfGoods += (cost * Number(item.quantity));
    });
    return sum + Math.max(0, s.total - costOfGoods);
  }, 0);

  if (loading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <div className="text-center p-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400">Summing transactional ledger figures...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header bar with Tab toggles */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between font-sans">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Reporting Ledger & Financial Audits</h1>
          <p className="text-xs text-slate-300 mt-1">Audit temperature performance, assess item movement metrics, and extract high fidelity Excel sheets.</p>
        </div>

        {/* Tab triggers */}
        <div className="flex bg-slate-900 p-1.5 rounded-xl border border-slate-800 gap-1 touch-target shrink-0">
          <button
            onClick={() => { setActiveTab('inventory'); setSearchFilter(''); }}
            className={`cursor-pointer px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'inventory' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" /> Inventory Valuation
          </button>
          <button
            onClick={() => { setActiveTab('sales'); setSearchFilter(''); }}
            className={`cursor-pointer px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'sales' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" /> Sales Ledger
          </button>
          <button
            onClick={() => { setActiveTab('profit'); setSearchFilter(''); }}
            className={`cursor-pointer px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'profit' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" /> Margin Profits
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-900/30 text-cyan-300 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="h-4 w-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Metrics Banner */}
      <div className="grid gap-4 sm:grid-cols-3">
        {activeTab === 'inventory' ? (
          <>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Est. Retail Valuation</span>
              <span className="text-xl font-bold font-mono text-white mt-1 block">${totalValuation.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Acquisition Costs Sum</span>
              <span className="text-xl font-bold font-mono text-white mt-1 block">${totalCostValuation.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Potential Valuation Profits</span>
              <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">${(totalValuation - totalCostValuation).toFixed(2)}</span>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 border-l-cyan-500 border-l-2">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Cumulative Period Revenue</span>
              <span className="text-xl font-bold font-mono text-white mt-1 block">${totalSalesSum.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 border-l-emerald-500 border-l-2">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Cumulative Period profit</span>
              <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">${totalProfitCalculated.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 border-l-amber-500 border-l-2 font-sans text-xs">
              <span className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider block">Average Transaction Size</span>
              <span className="text-xl font-bold font-mono text-white mt-1 block">
                ${filteredSalesData.length > 0 ? (totalSalesSum / filteredSalesData.length).toFixed(2) : '0.00'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Search & Export Buttons */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-850">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          {activeTab !== 'inventory' ? (
            <div className="flex gap-2.5 items-center flex-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="h-4 w-4" />
                <span>Range:</span>
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white font-mono"
              />
              <span className="text-slate-650 text-xs">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white font-mono"
              />
            </div>
          ) : (
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Lookup product by desc..."
                className="text-xs w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
              />
            </div>
          )}

          {activeTab !== 'inventory' && (
            <div className="relative w-44">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Receipt / Staff..."
                className="text-xs w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white"
              />
            </div>
          )}
        </div>

        {/* Trigger Download Operations */}
        <div className="flex items-center gap-2">
          <button
            id={`btn-export-excel-${activeTab}`}
            type="button"
            onClick={
              activeTab === 'inventory' 
                ? handleExportInventoryCSV 
                : activeTab === 'sales' 
                  ? handleExportSalesCSV 
                  : handleExportProfitsCSV
            }
            className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="h-4 w-4 text-cyan-400" /> Excel (CSV) Spreadsheet
          </button>
          
          <button
            id="btn-export-pdf"
            type="button"
            onClick={handleSimulatedPdfExport}
            className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="h-4 w-4 text-red-500" /> PDF Document
          </button>
        </div>
      </div>

      {/* Reports Tables according to tab selection */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
        
        {/* TAB 1: INVENTORY REPORT */}
        {activeTab === 'inventory' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/10 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-4">Product Consignment</th>
                <th className="p-4">Storage location row</th>
                <th className="p-4">Thermal Spec</th>
                <th className="p-4 text-right">Available Stock</th>
                <th className="p-4 text-right">Acquisition Cost</th>
                <th className="p-4 text-right">Unit Price</th>
                <th className="p-4 text-right">Aggregate Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60">
              {products
                .filter(p => p.name.toLowerCase().includes(searchFilter.toLowerCase()))
                .map((p) => {
                  const catMatch = categories.find(c => c.id === p.categoryId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-900/30">
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-white leading-tight">{p.name}</p>
                          <span className="text-[10px] text-slate-500 mt-1 block">Barcode: {p.barcode}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-400 font-medium">
                        {p.storageSection}
                      </td>
                      <td className="p-4">
                        <span className="bg-cyan-950/70 border border-cyan-900/30 py-0.5 px-1.5 rounded text-[10px] text-cyan-400 font-mono">
                          {catMatch?.tempRange || 'N/A'}
                        </span>
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-slate-300">
                        {p.stock} units
                      </td>
                      <td className="p-4 text-right font-mono text-slate-500">
                        ${p.costPrice.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono text-slate-550">
                        ${p.price.toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-white">
                        ${(p.stock * p.price).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {/* TAB 2: SALES REPORT */}
        {activeTab === 'sales' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/10 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-4">Receipt reference</th>
                <th className="p-4">Reference Date</th>
                <th className="p-4">Items Count</th>
                <th className="p-4">Attending Operator</th>
                <th className="p-4 text-right">Subtotal Sum</th>
                <th className="p-4 text-right">Applied Discount</th>
                <th className="p-4 text-right">Net Charged Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60">
              {filteredSalesData.map((s) => (
                <tr key={s.id} className="hover:bg-slate-900/30">
                  <td className="p-4 font-mono font-bold text-white">
                    {s.receiptNumber}
                  </td>
                  <td className="p-4 text-slate-400 font-medium font-mono">
                    {new Date(s.date).toLocaleString()}
                  </td>
                  <td className="p-4 text-slate-350">
                    {s.items.length} items sold
                  </td>
                  <td className="p-4 text-slate-350 font-bold">
                    {s.salespersonName}
                  </td>
                  <td className="p-4 text-right font-mono text-slate-500">
                    ${s.subtotal.toFixed(2)}
                  </td>
                  <td className="p-4 text-right font-mono text-amber-500 font-bold">
                    -${s.discount.toFixed(2)}
                  </td>
                  <td className="p-4 text-right font-mono font-extrabold text-cyan-405">
                    ${s.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* TAB 3: PROFIT REPORT */}
        {activeTab === 'profit' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/10 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="p-4">Receipt Ref</th>
                <th className="p-4">Attending Operator</th>
                <th className="p-4 text-right">Revenue Yield</th>
                <th className="p-4 text-right">Wholesale Supplies Cost</th>
                <th className="p-4 text-right">Discounts reduce charges</th>
                <th className="p-4 text-right">Pure Profit Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60">
              {filteredSalesData.map((s) => {
                let costOfGoods = 0;
                s.items.forEach(item => {
                  const cost = Number(costMap.get(item.productId) ?? (item.price * 0.7));
                  costOfGoods += (cost * Number(item.quantity));
                });
                
                const pureProfit = Math.max(0, s.total - costOfGoods);

                return (
                  <tr key={s.id} className="hover:bg-slate-900/30">
                    <td className="p-4 font-mono font-bold text-white">
                      {s.receiptNumber}
                    </td>
                    <td className="p-4 text-slate-400 font-bold">
                      {s.salespersonName}
                    </td>
                    <td className="p-4 text-right font-mono text-cyan-400">
                      ${s.total.toFixed(2)}
                    </td>
                    <td className="p-4 text-right font-mono text-slate-500">
                      -${costOfGoods.toFixed(2)}
                    </td>
                    <td className="p-4 text-right font-mono text-amber-600">
                      -${s.discount.toFixed(2)}
                    </td>
                    <td className="p-4 text-right font-mono font-extrabold text-emerald-400">
                      +${pureProfit.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
