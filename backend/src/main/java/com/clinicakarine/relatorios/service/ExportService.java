package com.clinicakarine.relatorios.service;

import com.clinicakarine.relatorios.dto.*;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

@Service
public class ExportService {

    // --- PDF ---

    public byte[] financeiroPdf(RelatorioFinanceiroResponse rel) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfDocument pdf = new PdfDocument(new PdfWriter(baos));
        Document doc = new Document(pdf);

        doc.add(new Paragraph("Relatorio Financeiro").setBold().setFontSize(16));
        doc.add(new Paragraph("Periodo: " + rel.getPeriodo()).setFontSize(10));
        doc.add(new Paragraph(" "));

        doc.add(new Paragraph("Entradas: R$ " + rel.getTotalEntradas()));
        doc.add(new Paragraph("Saidas: R$ " + rel.getTotalSaidas()));
        doc.add(new Paragraph("Saldo: R$ " + rel.getSaldo()).setBold());
        doc.add(new Paragraph(" "));

        Table table = new Table(UnitValue.createPercentArray(new float[]{12, 8, 15, 30, 12, 10, 13}))
            .useAllAvailableWidth();
        addHeaderCell(table, "Data");
        addHeaderCell(table, "Tipo");
        addHeaderCell(table, "Categoria");
        addHeaderCell(table, "Descricao");
        addHeaderCell(table, "Valor");
        addHeaderCell(table, "Status");
        addHeaderCell(table, "Pagamento");

        for (var item : rel.getItens()) {
            table.addCell(new Cell().add(new Paragraph(item.getData()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph(item.getTipo()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph(item.getCategoria()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph(item.getDescricao()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph("R$ " + item.getValor()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph(item.getStatus()).setFontSize(8)));
            table.addCell(new Cell().add(new Paragraph(item.getFormaPagamento() != null ? item.getFormaPagamento() : "-").setFontSize(8)));
        }

        doc.add(table);
        doc.close();
        return baos.toByteArray();
    }

    public byte[] terapeutasPdf(RelatorioTerapeutaResponse rel) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfDocument pdf = new PdfDocument(new PdfWriter(baos));
        Document doc = new Document(pdf);

        doc.add(new Paragraph("Relatorio por Terapeuta").setBold().setFontSize(16));
        doc.add(new Paragraph("Periodo: " + rel.getPeriodo()).setFontSize(10));
        doc.add(new Paragraph(" "));

        Table table = new Table(UnitValue.createPercentArray(new float[]{30, 15, 15, 15, 25}))
            .useAllAvailableWidth();
        addHeaderCell(table, "Terapeuta");
        addHeaderCell(table, "Atendimentos");
        addHeaderCell(table, "Realizados");
        addHeaderCell(table, "Cancelados");
        addHeaderCell(table, "Total Faturado");

        for (var t : rel.getTerapeutas()) {
            table.addCell(new Cell().add(new Paragraph(t.getNome()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(t.getTotalAtendimentos())).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(t.getRealizados())).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(t.getCancelados())).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph("R$ " + t.getTotalFaturado()).setFontSize(9)));
        }

        doc.add(table);
        doc.close();
        return baos.toByteArray();
    }

    public byte[] planosPdf(RelatorioPlanoResponse rel) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfDocument pdf = new PdfDocument(new PdfWriter(baos));
        Document doc = new Document(pdf);

        doc.add(new Paragraph("Relatorio por Plano de Saude").setBold().setFontSize(16));
        doc.add(new Paragraph("Periodo: " + rel.getPeriodo()).setFontSize(10));
        doc.add(new Paragraph(" "));

        Table table = new Table(UnitValue.createPercentArray(new float[]{25, 15, 15, 15, 15, 15}))
            .useAllAvailableWidth();
        addHeaderCell(table, "Plano");
        addHeaderCell(table, "Faturado");
        addHeaderCell(table, "Pago");
        addHeaderCell(table, "Glosado");
        addHeaderCell(table, "% Glosa");
        addHeaderCell(table, "Guias");

        for (var p : rel.getPlanos()) {
            table.addCell(new Cell().add(new Paragraph(p.getNome()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph("R$ " + p.getTotalFaturado()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph("R$ " + p.getTotalPago()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph("R$ " + p.getTotalGlosado()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(p.getPercentualGlosa() + "%").setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(p.getTotalGuias())).setFontSize(9)));
        }

        doc.add(table);
        doc.close();
        return baos.toByteArray();
    }

    public byte[] inadimPdf(RelatorioInadimplentesResponse rel) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfDocument pdf = new PdfDocument(new PdfWriter(baos));
        Document doc = new Document(pdf);

        doc.add(new Paragraph("Relatorio de Inadimplentes").setBold().setFontSize(16));
        doc.add(new Paragraph("Total: " + rel.getTotalInadimplentes() + " | Valor total: R$ " + rel.getValorTotalDevido()).setFontSize(10));
        doc.add(new Paragraph(" "));

        Table table = new Table(UnitValue.createPercentArray(new float[]{25, 15, 15, 10, 15, 20}))
            .useAllAvailableWidth();
        addHeaderCell(table, "Paciente");
        addHeaderCell(table, "CPF");
        addHeaderCell(table, "Telefone");
        addHeaderCell(table, "Atrasados");
        addHeaderCell(table, "Valor Devido");
        addHeaderCell(table, "Venc. Antigo");

        for (var p : rel.getPacientes()) {
            table.addCell(new Cell().add(new Paragraph(p.getNome()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(p.getCpf()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(p.getTelefone() != null ? p.getTelefone() : "-").setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(p.getLancamentosAtrasados())).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph("R$ " + p.getValorDevido()).setFontSize(9)));
            table.addCell(new Cell().add(new Paragraph(p.getVencimentoMaisAntigo() != null ? p.getVencimentoMaisAntigo() : "-").setFontSize(9)));
        }

        doc.add(table);
        doc.close();
        return baos.toByteArray();
    }

    // --- Excel ---

    public byte[] financeiroExcel(RelatorioFinanceiroResponse rel) throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Financeiro");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Relatorio Financeiro — " + rel.getPeriodo());

            Row summaryRow = sheet.createRow(1);
            summaryRow.createCell(0).setCellValue("Entradas: R$ " + rel.getTotalEntradas());
            summaryRow.createCell(2).setCellValue("Saidas: R$ " + rel.getTotalSaidas());
            summaryRow.createCell(4).setCellValue("Saldo: R$ " + rel.getSaldo());

            String[] headers = {"Data", "Tipo", "Categoria", "Descricao", "Valor", "Status", "Pagamento"};
            Row headerRow = sheet.createRow(3);
            for (int i = 0; i < headers.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 4;
            for (var item : rel.getItens()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(item.getData());
                row.createCell(1).setCellValue(item.getTipo());
                row.createCell(2).setCellValue(item.getCategoria());
                row.createCell(3).setCellValue(item.getDescricao());
                row.createCell(4).setCellValue(item.getValor().doubleValue());
                row.createCell(5).setCellValue(item.getStatus());
                row.createCell(6).setCellValue(item.getFormaPagamento() != null ? item.getFormaPagamento() : "");
            }

            for (int i = 0; i < headers.length; i++) sheet.autoSizeColumn(i);
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    public byte[] terapeutasExcel(RelatorioTerapeutaResponse rel) throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Terapeutas");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Relatorio por Terapeuta — " + rel.getPeriodo());

            String[] headers = {"Terapeuta", "Atendimentos", "Realizados", "Cancelados", "Valor/Sessao", "Total Faturado"};
            Row headerRow = sheet.createRow(2);
            for (int i = 0; i < headers.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 3;
            for (var t : rel.getTerapeutas()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(t.getNome());
                row.createCell(1).setCellValue(t.getTotalAtendimentos());
                row.createCell(2).setCellValue(t.getRealizados());
                row.createCell(3).setCellValue(t.getCancelados());
                row.createCell(4).setCellValue(t.getValorPorSessao().doubleValue());
                row.createCell(5).setCellValue(t.getTotalFaturado().doubleValue());
            }

            for (int i = 0; i < headers.length; i++) sheet.autoSizeColumn(i);
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    public byte[] planosExcel(RelatorioPlanoResponse rel) throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Planos");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Relatorio por Plano — " + rel.getPeriodo());

            String[] headers = {"Plano", "Faturado", "Pago", "Glosado", "% Glosa", "Guias"};
            Row headerRow = sheet.createRow(2);
            for (int i = 0; i < headers.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 3;
            for (var p : rel.getPlanos()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(p.getNome());
                row.createCell(1).setCellValue(p.getTotalFaturado().doubleValue());
                row.createCell(2).setCellValue(p.getTotalPago().doubleValue());
                row.createCell(3).setCellValue(p.getTotalGlosado().doubleValue());
                row.createCell(4).setCellValue(p.getPercentualGlosa().doubleValue());
                row.createCell(5).setCellValue(p.getTotalGuias());
            }

            for (int i = 0; i < headers.length; i++) sheet.autoSizeColumn(i);
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    public byte[] inadimExcel(RelatorioInadimplentesResponse rel) throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Inadimplentes");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row titleRow = sheet.createRow(0);
            titleRow.createCell(0).setCellValue("Relatorio de Inadimplentes — Total: " + rel.getTotalInadimplentes());

            String[] headers = {"Paciente", "CPF", "Telefone", "Atrasados", "Valor Devido", "Venc. Antigo"};
            Row headerRow = sheet.createRow(2);
            for (int i = 0; i < headers.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 3;
            for (var p : rel.getPacientes()) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(p.getNome());
                row.createCell(1).setCellValue(p.getCpf());
                row.createCell(2).setCellValue(p.getTelefone() != null ? p.getTelefone() : "");
                row.createCell(3).setCellValue(p.getLancamentosAtrasados());
                row.createCell(4).setCellValue(p.getValorDevido().doubleValue());
                row.createCell(5).setCellValue(p.getVencimentoMaisAntigo() != null ? p.getVencimentoMaisAntigo() : "");
            }

            for (int i = 0; i < headers.length; i++) sheet.autoSizeColumn(i);
            wb.write(baos);
            return baos.toByteArray();
        }
    }

    // --- Helpers ---

    private void addHeaderCell(Table table, String text) {
        table.addHeaderCell(new Cell().add(new Paragraph(text).setBold().setFontSize(9))
            .setTextAlignment(TextAlignment.CENTER));
    }

    private CellStyle createHeaderStyle(Workbook wb) {
        CellStyle style = wb.createCellStyle();
        Font font = wb.createFont();
        font.setBold(true);
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }
}
