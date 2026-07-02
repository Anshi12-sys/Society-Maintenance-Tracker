import PDFDocument from 'pdfkit';
import logger from '../utils/logger.js';

/**
 * Generate a PDF report of complaints and stream it to the client
 * @param {Array} complaints - List of populated complaints
 * @param {Object} res - Express response stream
 */
export const generateComplaintsPDF = (complaints, res) => {
  try {
    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    // Stream the PDF directly to response
    doc.pipe(res);

    // Document Header
    doc
      .fillColor('#2b6cb0')
      .fontSize(20)
      .text('Antigravity Heights Co-Op Housing', { align: 'center' })
      .moveDown(0.2);
    
    doc
      .fillColor('#4a5568')
      .fontSize(12)
      .text('Society Maintenance - Complaints Summary Report', { align: 'center' })
      .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' })
      .moveDown(1.5);

    // Draw horizontal separator rule
    doc.strokeColor('#cbd5e0').lineWidth(1).moveTo(30, 85).lineTo(565, 85).stroke().moveDown(1);

    // Table Header Columns
    doc.fillColor('#1a202c').fontSize(10).font('Helvetica-Bold');
    doc.text('ID', 30, 100);
    doc.text('Title', 80, 100);
    doc.text('Flat', 220, 100);
    doc.text('Category', 280, 100);
    doc.text('Priority', 380, 100);
    doc.text('Status', 440, 100);
    doc.text('Created At', 500, 100);

    // Separator under header
    doc.strokeColor('#718096').lineWidth(1).moveTo(30, 115).lineTo(565, 115).stroke();

    let yPosition = 125;
    doc.font('Helvetica');

    complaints.forEach((complaint, index) => {
      // If table runs off the page, add a new page
      if (yPosition > 780) {
        doc.addPage();
        yPosition = 50; // Reset Y positioning on new page
        
        // Re-draw Headers
        doc.fillColor('#1a202c').fontSize(10).font('Helvetica-Bold');
        doc.text('ID', 30, yPosition);
        doc.text('Title', 80, yPosition);
        doc.text('Flat', 220, yPosition);
        doc.text('Category', 280, yPosition);
        doc.text('Priority', 380, yPosition);
        doc.text('Status', 440, yPosition);
        doc.text('Created At', 500, yPosition);
        doc.strokeColor('#718096').lineWidth(1).moveTo(30, yPosition + 15).lineTo(565, yPosition + 15).stroke();
        yPosition += 25;
        doc.font('Helvetica');
      }

      const shortId = complaint._id.toString().substring(18);
      const title = complaint.title.length > 22 ? complaint.title.substring(0, 20) + '..' : complaint.title;
      const flat = complaint.resident ? complaint.resident.flatNumber || 'N/A' : 'N/A';
      const category = complaint.category ? complaint.category.name : 'N/A';
      const priority = complaint.priority.toUpperCase();
      const status = complaint.status.replace('_', ' ').toUpperCase();
      const date = new Date(complaint.createdAt).toLocaleDateString();

      // Alternating row background for premium feel
      if (index % 2 === 0) {
        doc
          .fillColor('#f7fafc')
          .rect(28, yPosition - 4, 540, 18)
          .fill();
      }

      // Write data row
      doc.fillColor('#2d3748').fontSize(9);
      doc.text(`#${shortId}`, 30, yPosition);
      doc.text(title, 80, yPosition);
      doc.text(flat, 220, yPosition);
      doc.text(category, 280, yPosition);
      
      // Color code priority
      if (priority === 'URGENT') doc.fillColor('#e53e3e');
      else if (priority === 'HIGH') doc.fillColor('#dd6b20');
      else doc.fillColor('#2d3748');
      doc.text(priority, 380, yPosition);

      // Color code status
      doc.fillColor('#2d3748');
      if (status === 'RESOLVED') doc.fillColor('#38a169');
      else if (status === 'CLOSED') doc.fillColor('#3182ce');
      doc.text(status, 440, yPosition);

      doc.fillColor('#718096').text(date, 500, yPosition);

      yPosition += 20;
    });

    // Summary footer details
    yPosition += 15;
    doc.strokeColor('#cbd5e0').lineWidth(1).moveTo(30, yPosition).lineTo(565, yPosition).stroke();
    yPosition += 10;
    doc
      .fillColor('#4a5568')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(`Total Complaints Listed: ${complaints.length}`, 30, yPosition)
      .text('Confidential - Internal Use Only', 400, yPosition);

    doc.end();
  } catch (error) {
    logger.error(`Failed to generate PDF: ${error.message}`);
    throw error;
  }
};
