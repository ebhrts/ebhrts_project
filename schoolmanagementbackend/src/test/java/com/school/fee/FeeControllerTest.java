package com.school.fee;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FeeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @WithMockUser(username = "teacher1", roles = "TEACHER")
    void teacherCanLoadAndSearchStudentFeesFromDatabase() throws Exception {
        MvcResult listResult = mockMvc.perform(get("/api/fees/teacher/students"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode rows = objectMapper.readTree(listResult.getResponse().getContentAsString());
        assertThat(rows.isArray()).isTrue();

        if (!rows.isEmpty()) {
            JsonNode first = rows.get(0);
            if (!first.get("studentId").isNull()) {
                String sid = first.get("studentId").asText();
                MvcResult bySid = mockMvc.perform(get("/api/fees/teacher/students").param("query", sid))
                        .andExpect(status().isOk())
                        .andReturn();
                assertThat(objectMapper.readTree(bySid.getResponse().getContentAsString()).size()).isGreaterThanOrEqualTo(1);
            }
            if (!first.get("admissionId").isNull()) {
                String aid = first.get("admissionId").asText();
                MvcResult byAid = mockMvc.perform(get("/api/fees/teacher/students").param("query", aid))
                        .andExpect(status().isOk())
                        .andReturn();
                assertThat(objectMapper.readTree(byAid.getResponse().getContentAsString()).size()).isGreaterThanOrEqualTo(1);
            }
            if (!first.get("idCardNumber").isNull() && !first.get("idCardNumber").asText().isBlank()) {
                String card = first.get("idCardNumber").asText();
                MvcResult byCard = mockMvc.perform(get("/api/fees/teacher/students").param("query", card))
                        .andExpect(status().isOk())
                        .andReturn();
                assertThat(objectMapper.readTree(byCard.getResponse().getContentAsString()).size()).isGreaterThanOrEqualTo(1);
            }
        }

        MvcResult emptyResult = mockMvc.perform(get("/api/fees/teacher/students").param("query", "__NON_EXISTENT_ID__"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(emptyResult.getResponse().getContentAsString())).isEmpty();
    }

    @Test
    @Transactional
    @WithMockUser(username = "teacher1", roles = "TEACHER")
    void teacherCanUpdateStudentFeeInTransaction() throws Exception {
        MvcResult listResult = mockMvc.perform(get("/api/fees/teacher/students"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode rows = objectMapper.readTree(listResult.getResponse().getContentAsString());
        if (rows.isEmpty()) {
            return;
        }

        JsonNode first = rows.get(0);
        String identifier = !first.get("idCardNumber").isNull() && !first.get("idCardNumber").asText().isBlank()
                ? first.get("idCardNumber").asText()
                : !first.get("admissionId").isNull()
                    ? first.get("admissionId").asText()
                    : first.get("studentId").asText();

        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "totalFee", 40000,
                "amountPaid", 15000
        ));

        MvcResult updateResult = mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode updated = objectMapper.readTree(updateResult.getResponse().getContentAsString());
        assertThat(updated.get("totalFee").decimalValue()).isEqualByComparingTo("40000");
        assertThat(updated.get("totalPaid").decimalValue()).isEqualByComparingTo("15000");
        assertThat(updated.get("term1Paid").decimalValue()).isEqualByComparingTo("10000");
        assertThat(updated.get("term2Paid").decimalValue()).isEqualByComparingTo("5000");
        assertThat(updated.get("pendingAmount").decimalValue()).isEqualByComparingTo("25000");

        String addBody = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "totalFee", 40000,
                "amountPaid", 7000,
                "addToPaid", true
        ));

        MvcResult addResult = mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(addBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode added = objectMapper.readTree(addResult.getResponse().getContentAsString());
        assertThat(added.get("totalFee").decimalValue()).isEqualByComparingTo("40000");
        assertThat(added.get("totalPaid").decimalValue()).isEqualByComparingTo("22000");
        assertThat(added.get("term1Paid").decimalValue()).isEqualByComparingTo("10000");
        assertThat(added.get("term2Paid").decimalValue()).isEqualByComparingTo("10000");
        assertThat(added.get("term3Paid").decimalValue()).isEqualByComparingTo("2000");
        assertThat(added.get("pendingAmount").decimalValue()).isEqualByComparingTo("18000");

        String editBody = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "totalFee", 40000,
                "amountPaid", 12000,
                "addToPaid", false
        ));

        MvcResult editResult = mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(editBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode edited = objectMapper.readTree(editResult.getResponse().getContentAsString());
        assertThat(edited.get("totalFee").decimalValue()).isEqualByComparingTo("40000");
        assertThat(edited.get("totalPaid").decimalValue()).isEqualByComparingTo("12000");
        assertThat(edited.get("term1Paid").decimalValue()).isEqualByComparingTo("10000");
        assertThat(edited.get("term2Paid").decimalValue()).isEqualByComparingTo("2000");
        assertThat(edited.get("term3Paid").decimalValue()).isEqualByComparingTo("0");
        assertThat(edited.get("pendingAmount").decimalValue()).isEqualByComparingTo("28000");
    }

    @Test
    @Transactional
    @WithMockUser(username = "teacher1", roles = "TEACHER")
    void teacherCanUpdateAndRetrieveTransportFeeWithoutDoubleCounting() throws Exception {
        MvcResult listResult = mockMvc.perform(get("/api/fees/teacher/students"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode rows = objectMapper.readTree(listResult.getResponse().getContentAsString());
        if (rows.isEmpty()) {
            return;
        }

        JsonNode first = rows.get(0);
        assertThat(first.has("transportFee")).isTrue();
        String identifier = !first.get("idCardNumber").isNull() && !first.get("idCardNumber").asText().isBlank()
                ? first.get("idCardNumber").asText()
                : !first.get("admissionId").isNull()
                    ? first.get("admissionId").asText()
                    : first.get("studentId").asText();

        String createTransportBody = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "tuitionFee", 20000,
                "transportFee", 5000,
                "amountPaid", 10000,
                "addToPaid", false
        ));

        MvcResult createdResult = mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createTransportBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode created = objectMapper.readTree(createdResult.getResponse().getContentAsString());
        assertThat(created.get("tuitionFee").decimalValue()).isEqualByComparingTo("20000");
        assertThat(created.get("transportFee").decimalValue()).isEqualByComparingTo("5000");
        assertThat(created.get("totalFee").decimalValue()).isEqualByComparingTo("25000");
        assertThat(created.get("totalPaid").decimalValue()).isEqualByComparingTo("10000");
        assertThat(created.get("pendingAmount").decimalValue()).isEqualByComparingTo("15000");

        String negativeTransportBody = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "tuitionFee", 20000,
                "transportFee", -500,
                "amountPaid", 0,
                "addToPaid", true
        ));

        mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(negativeTransportBody))
                .andExpect(status().isBadRequest());

        String zeroTransportBody = objectMapper.writeValueAsString(java.util.Map.of(
                "query", identifier,
                "tuitionFee", 20000,
                "transportFee", 0,
                "amountPaid", 10000,
                "addToPaid", false
        ));

        MvcResult zeroResult = mockMvc.perform(put("/api/fees/teacher/update")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(zeroTransportBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode zeroUpdated = objectMapper.readTree(zeroResult.getResponse().getContentAsString());
        assertThat(zeroUpdated.get("transportFee").decimalValue()).isEqualByComparingTo("0");
        assertThat(zeroUpdated.get("totalFee").decimalValue()).isEqualByComparingTo("20000");
        assertThat(zeroUpdated.get("pendingAmount").decimalValue()).isEqualByComparingTo("10000");
    }
}
