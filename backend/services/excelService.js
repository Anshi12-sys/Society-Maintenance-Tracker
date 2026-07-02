import ExcelJS from 'exceljs';
import logger from '../utils/logger.js';

/**
 * Generate an Excel report of complaints and stream to client
 * @param {Array} complaints - List of populated complaints
 * @param {Object} res - Express response stream
 */
export const generateComplaintsExcel = async (complaints, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Complaints Registry');

    // Title Row
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Antigravity Heights Co-Op Housing - Complaints Registry';
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '2B6CB0' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(1).height = 40;

    // Subtitle Row
    worksheet.mergeCells('A2:J2');
    const subtitleCell = worksheet.getCell('A2');
    subtitleCell.value = `Exported on: ${new Date().toLocaleString()} | Total Records: ${complaints.length}`;
    subtitleCell.font = { name: 'Arial', size: 10, italic: true };
    subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(2).height = 20;

    // Define Columns
    worksheet.columns = [
      { header: 'Complaint ID', key: 'id', width: 25 },
      { header: 'Title', key: 'title', width: 30 },
      { header: 'Resident Name', key: 'residentName', width: 20 },
      { header: 'Flat No', key: 'flatNumber', width: 12 },
      { header: 'Category', key: 'category', width: 18 },
      { header: 'Priority', key: 'priority', width: 12 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Assigned Staff', key: 'staffName', width: 20 },
      { header: 'SLA Expiry', key: 'slaExpiry', width: 22 },
      { header: 'Created Date', key: 'createdAt', width: 22 },
    ];

    // Style Header Row (Row 3)
    const headerRow = worksheet.getRow(3);
    headerRow.height = 25;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '4A5568' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'medium' },
        right: { style: 'thin' },
      };
    });

    // Add Data Rows
    complaints.forEach((comp) => {
      worksheet.addRow({
        id: comp._id.toString(),
        title: comp.title,
        residentName: comp.resident ? comp.resident.name : 'N/A',
        flatNumber: comp.resident ? comp.resident.flatNumber || 'N/A' : 'N/A',
        category: comp.category ? comp.category.name : 'N/A',
        priority: comp.priority.toUpperCase(),
        status: comp.status.replace('_', ' ').toUpperCase(),
        staffName: comp.assignedStaff ? comp.assignedStaff.name : 'Unassigned',
        slaExpiry: comp.slaExpiry ? new Date(comp.slaExpiry).toLocaleString() : 'N/A',
        createdAt: new Date(comp.createdAt).toLocaleString(),
      });
    });

    // Style Data Rows
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber <= 3) return; // skip header and title rows
      
      row.height = 20;
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Arial', size: 10 };
        cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 || colNumber === 2 ? 'left' : 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'E2E8F0' } },
          left: { style: 'thin', color: { argb: 'E2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
          right: { style: 'thin', color: { argb: 'E2E8F0' } },
        };

        // Alternate row shading
        if (rowNumber % 2 === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F7FAFC' } };
        }

        // Color priority cells
        if (colNumber === 6) {
          const val = cell.value.toString();
          if (val === 'URGENT') {
            cell.font = { bold: true, color: { argb: 'C53030' } };
          } else if (val === 'HIGH') {
            cell.font = { bold: true, color: { argb: 'DD6B20' } };
          }
        }

        // Color status cells
        if (colNumber === 7) {
          const val = cell.value.toString();
          if (val === 'RESOLVED') {
            cell.font = { bold: true, color: { argb: '2F855A' } };
          } else if (val === 'CLOSED') {
            cell.font = { bold: true, color: { argb: '2B6CB0' } };
          }
        }
      });
    });

    // Write to stream
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=complaints-export.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error(`Failed to generate Excel: ${error.message}`);
    throw error;
  }
};
