package baddee.japanese_dictionary_services.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.Statement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Checks that the integration tests run as the read-only role of production, not the owner, so a
 * write the app attempted would fail here as it does there (N1.5, D23).
 */
class ReadOnlyRoleIT extends IntegrationTest {

	@Autowired
	JdbcTemplate jdbc;

	@Test
	void appConnectsAsTheReaderAndCannotWrite() {
		assertThat(jdbc.queryForObject("select current_user", String.class)).isEqualTo(READER_ROLE);
		// The containers are shared and never reset, so the attempt is rolled back should the guard ever regress.
		assertThatThrownBy(() -> jdbc.execute((ConnectionCallback<Void>) connection -> {
			// The pool marks connections read-only; lift that so the role's grants, not the session, are what is tested.
			connection.setReadOnly(false);
			connection.setAutoCommit(false);
			try (Statement statement = connection.createStatement()) {
				statement.execute("delete from name_entry");
				return null;
			} finally {
				connection.rollback();
				connection.setAutoCommit(true);
				connection.setReadOnly(true);
			}
		})).rootCause().hasMessageContaining("permission denied");
	}
}
